// The live battle screen: the arena drawn from battlemap.js, the creatures and their effects, the
// controls (a controller's left stick, the keys, a click or a finger on the arena; a move button, a
// face button or a key for each move), the question that freezes the action when a move is used,
// the HUD and the end of the battle. The rules are livebattle.js's and rules.js's; this only shows them.

import { coverPage } from "./coverpage.js";
import { iconOf, itemById } from "./advitems.js";
import { blowSize } from "./advfinish-draw.js";
import { CHAINS, COATS } from "./advcombo.js"; // (Adventure's chain effects)
import { h, state as appState, toast } from "../app.js";
import { icon as lineIcon } from "../icons.js";
import { openModal } from "../components/modal.js";
import { actionHeld, claimRightStick, controllerArea, controllerSetting, onPadInput, padAim, padInUse, padSteer, padStyle } from "../gamepad.js";
import { feature } from "../prototype.js";
import { readingShareLine } from "../components/readingshare.js";
import { pageLook, pausePage, pausePageOn, walkWords } from "./pausepage.js"; // (prototype pause_page)
import { magicShields, sizesOf } from "./magicshield.js"; // (prototype magic_shield)
import { fullMap, inputName } from "../padmap.js";
import { detectLanguage, setLang } from "../languages.js";
import { t } from "../i18n.js";
import { BOSSES, MOVE_STYLES, TYPES, hasHeavy, moveById, moveIcon } from "./data.js";
import { BOSS_FX, BOSS_LOOK, HALF_REACH, SPIRAL_MAX, STONE_R, bossMove, isBossMove, lookOf, moveBoss, raidBossName } from "./raid.js";
import { MOODS, TRICK_TEXT, lookColours, raidSheets } from "./raidvariants.js";
import { gapArrows, gapHalf, waveAlpha } from "./ringshape.js";
import { HIT_R, WAVE_S, waveOf } from "./crowdbattle.js";
import { raidFxDrawer, recolour } from "./raidfx-draw.js";
import { elementOfVersion, raidMatchup, standing } from "./raidelements.js";
import { bodyOf, clockOf } from "./raidbody.js";
import { solveRig } from "./bossrig.js";
import { bodyDrawer } from "./raidbody-draw.js";
import { drawsRaid, raidStrips } from "./raidstrips-draw.js";
import { groundFile } from "./groundwarn.js";
import { REACTS, forgettingDrawer, ownsZone } from "./raidforget-draw.js";
import { rampOf } from "./raidfxart.js";
import { WELL_KNOWN_XP, aimStyle, answerQuestion, battleWordsFor, finishBattle, pickQuestion, setAimStyle } from "./rules.js";
import { drawPiece, groundDecals, lampPiece, pieceFiles, pieceOf, propsDrawer, lookNow } from "./newprops.js";
import { shownFile } from "./artgate.js";
import { softDrawer } from "./softground.js";
import { cliffFiles } from "./advheight.js";
import { isGlass } from "./glass.js";
import { waitedOut, RAIN_DROPS, RAIN_HAZE, WARN_EDGE, clearRain, nightGlow, rainLight, shownLight } from "./clearview.js";
import { FRAME, HOLD_MS, animAt, artReady, artStats, composeCreature, dashOf, drawLiving, drawingOf, flareGlass, FORGET_MS, icon, iconEl, loadImage, releaseArt, sceneGate, strideWatch } from "./render.js";
import { isType } from "./remote.js";
import { announce, getGame, saveGame, sfx } from "./game.js";
import { HUNGRY_PERCENT, wantedFood } from "./hunger-ui.js";
import * as social from "../social.js";
import { badgeToast, battleDictionary, moveHelp, moveLine, moveTagText, openBattleMenu } from "./battle-ui.js";
import * as arena from "./battlemap.js";
import { HAZARDS, ORNAMENTS, PROPS, ROOFS, ROOF_EXTRAS, TERRAIN, drawLayers, generateMap, litCell, propCell, roofRows } from "./battlemap.js";
import { calm, rainDrops, rainShade } from "./daylight-ui.js";
import { shotDrawer } from "./shotdraw.js"; // (prototype shot_looks)
import { SHADE, groundLum, nightLum, rimWatch } from "./darkrim.js";
import { NIGHT_DARK, darkAt, hourOf, nightShare, rainyOn } from "./daylight.js";
import { FRAME_MIN_MS, arenaLights, battleSky, frameWatch, lightingLevel, stepDown, upLevel } from "./lighting.js";
import { finish as lightFinish, halos, lightMap } from "./lighting-ui.js";
import { steadyEdge } from "./steadywindow.js";
import { airDrawer } from "./advair-draw.js";
import { leanTo } from "./advboss-page.js";
import { RING_EXTRA, attackPath, innerArrows } from "./hurtshape.js";
import { burstSpots, dangerZones, frontAt, glowOf, groundWarner, harmless, lookOfMove, takesMove, takesZone } from "./groundwarn.js";
import { darkGround } from "./foerim.js";
import { BURSTS, CREST, FOG_TILE, LEAP_BURST, OWN_FX, PLAIN_HIT, SHARDS, PATTERNED, attackRow, fxElement, groundOf, lookNameOf } from "./ownfx.js";
import { FX_PLAY as FOE_FX_PLAY, drawsOwn, familyOf, fxFile, fxSpots, warnsOwn } from "./advfoefx.js";
import { attackDrawer } from "./drawnattack.js";
import { hitWatch } from "./hitlook.js";
import { motionDrawer } from "./motiondraw.js";
import { AIM_S, AIM_WAIT_MAX, COMBO, HOLD_S, IDK, PRESS_S, answer, axeAngle, battleResult, crackAt, fire, input, newLiveBattle, quizCancel, spendHint, spikeFrame, step, usePotion, view } from "./livebattle.js";
import { leaderById } from "./gyms.js";
import { answerPart } from "./answersay.js";
import { isChallengeWord } from "./challenge.js";
import { snippetPlayer } from "../snippetplayer.js";
import { cardSayer, stopDevice } from "../voiceplay.js";
import { fitQuestion, fitSteps, holdHeight, steady } from "../components/steady.js";
import { problemLink } from "../components/problemlink.js";
import { drew } from "./away.js";
import { windowWatch, wordsShield } from "./safewindow.js";
import { drawWay, markWay } from "./wayarrow-draw.js";
import { mapTap, mapUnder } from "./bigmap.js";
import { freshPress } from "./freshpress.js";
import { cardFight, cardsInFights } from "./battlecard.js";
import { artPx, clearSpot, sealsOf, newCardShow, wordSpot } from "./papyruscard.js";
import { OVER, hasEvery, newOvers } from "./overcard.js";
import { newMorph } from "./cardmorph-ui.js";
import { newSay } from "./stonesay.js";
import { cardMarks, sayOnce } from "./cardmarks.js";
import { WAYSTONE_CARDS } from "./adventure.js";
import { coinsSay } from "./clearscreen.js";
import { FIN, breakBlows } from "./advcombat.js";
import { CHEVRON, bob, chevrons, clearOf, hintArrow, warnSign } from "./bosshints-draw.js";
import * as trick from "./bosstrick-ui.js";
import { brokenOpen, glance, trickHit } from "./trickhit-ui.js";
import { crewFx, faceBy } from "./advcrewshow-ui.js";
import { STUN } from "./advstun.js";
import { borderOf, headOf, helpLines, newLines } from "./cardwords.js";
import { cardsFor } from "./cardrules.js";
import { dragged, fightBegan, newDrag, teachOnce } from "./carddrag.js";
import { newPixels } from "./cardpixels.js";
import { foundList } from "./foundlist.js";
import { ART_PX, FINE_BY, cardsLoaded, fineCards, loadCards, part, partUrl, picIn, pictureFor, pxOf } from "./cardart.js";
import { handFingers, turnOver } from "./cardhand.js";
import { newJoins } from "./cardjoin.js";
import { backName } from "./cardtop.js";
import { backsOn, wornBack } from "./cardbacks.js";
import { formOf } from "./battleform.js";
import { FILE as STONE_FILE, endWall, stoneLook } from "./stonelook.js";
import { ART as STONE_PX } from "./stonelayout.js";
import { typingIn } from "./jumpkey.js";
import { jumpHint, walkHint, walkKeys, walkSay, WASD } from "./walkhint.js";

const ART = new URL("../../game-art/", import.meta.url).href;
const TILE = 16;
const BEYOND = "#0e0b16"; // the colour beyond the arena's edges
const TOP = 36;           // the camera may show this much above the arena's top row, so a creature standing there keeps its head
// The camera (the owner: "the screen zooms in and focuses on the creature, showing the area around it when it moves",
// like Realm of the Mad God): a window on the world that follows the player's creature. Its size comes from the
// screen: whole device pixels per game pixel (sharp art), with the window's longer side as near to VIEW_LONG world px
// as that allows (about 620 x 300 on a computer, 360 x 520 on an upright phone).
const VIEW_LONG = 560;
const LEAD = 0.3;         // seconds of movement the camera looks ahead (a small lead where the creature is going)
const FOLLOW = 5;         // how fast the camera catches up (higher: tighter)
const ANIM_MS = 200;      // a frame of the water, lava and other moving ground (the same frame on every tile)
// Where each move and each answer sits: a 2 x 2 block shaped like the controller's face buttons turned a
// quarter (X Y over A B), so the button on the controller is where its answer is on the screen.
// `slot` is which move (or answer) the place holds; `keys` the keyboard's (U I over J K, or 1 2 over 3 4).
const PLACES = [{ slot: 2, action: "move3", keys: ["u", "1"] }, { slot: 3, action: "move4", keys: ["i", "2"] },
  { slot: 0, action: "move1", keys: ["j", "3"] }, { slot: 1, action: "move2", keys: ["k", "4"] }];
const STEER_KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
// Until the terrain art is drawn: a colour for each ground (the shapes come from the edge bits).
const PLACEHOLDER = { grass: "#5f9442", dirt: "#8a6a45", sand: "#d8c27c", snow: "#e8eef4", ash: "#5b5458", cave_floor: "#4a4452",
  tall_grass: "#3d7f35", flowers: "#c46fae", forest_floor: "#4b5f2c", mud: "#6b4a2e", shallows: "#4f8fd0", deep_water: "#24508f",
  ice: "#bfe6f2", high: "#a08a62", cobbles: "#8d8a86", crystals: "#9a7ff0", coals: "#c2482c", lava: "#f06a1d", shadow: "#2c2440",
  spring: "#58d2c6", bridge: "#9b6b3c", wall: "#56535c",
  // the built places (also the minimap's colours): walls dark, floors light, so rooms and corridors read at a glance
  fort_wall: "#5f5a66", dungeon_wall: "#1f1b26", house_wall: "#6b4a34", fence: "#8a6a45", wood_floor: "#a8794a", stone_floor: "#8e8a92",
  hall_wall: "#7a6f62", carpet: "#a8323c", farmland: "#6e4a2c", wheat: "#d8b04a", fountain: "#5aa8d8", spikes: "#6d6a76",
  cracked_wall: "#1f1b26" }; // (a cracked wall looks like any other on the minimap: it is a secret)
// A roof before its art is drawn: a colour for each style.
const ROOF_COLOUR = { thatch: "#c9a14a", red: "#b4553a", slate: "#4e5a6e", shingle: "#7a5234", tower: "#4e5a6e" };
const LIGHT = { night: "rgba(18, 24, 70, .32)", dim: "rgba(0, 0, 0, .22)", warm: "rgba(255, 110, 40, .08)" };
// (prototype adv_light, with the lighting setting off: an Adventure area's look as one plain shade, a dusk look too)
const UNLIT = { ...LIGHT, dark: LIGHT.dim, purple: "rgba(40, 10, 70, .22)", dusk: "rgba(70, 30, 80, .14)" };
/** A warm look's glow at `share` of its usual strength (an Adventure look's own `glow`, advareas variants: less of it
 * where the ground is already orange and things would sink into it). */
const warmAt = (share) => (share >= 0 && share < 1 ? `rgba(255, 110, 40, ${(0.08 * share).toFixed(3)})` : LIGHT.warm);
// The effects (game-art/battle/fx/), and the older battle art to show while one isn't drawn yet.
const FX_OLD = { projectile: (el) => `battle/shot_${el}.png`, impact: (el) => `battle/hit_${el}.png`, guard: () => "battle/shield.png",
  heal: () => "battle/heal.png", power: () => "battle/boost.png", faint: () => "battle/faint.png", miss: () => "battle/glance.png",
  dust: () => "fx/dust.png", charge: () => "fx/surge.png", burst: (el) => `battle/hit_${el}.png` };
const PER_ELEMENT = new Set(["projectile", "impact", "burst", "beam", "trail", "wave", "orb", "strike", "mark", "slash"]);
// The more kinds of attack (prototype "move_variety", game/art-src/battle-fx/moves2.py): waves (copies of one front make
// cone and ring waves), orbs, strikes falling from above, ground marks round an area's edge, slashes, burrowing earth.
const NEW_FX = ["wave", "orb", "strike", "mark", "slash"];
// How each effect plays (web/game-art/battle/fx/README.md): ms per frame (one number, or one per frame), whether it
// loops, and its anchor: the point of the frame put on the spot in the world, as a share of the frame's size (so the
// older, smaller art stands in at the same place).
const FX_INFO = {
  projectile: { ms: 70, loop: true, at: [0.5, 0.5] },
  impact: { ms: [60, 90, 70, 70, 90, 110], at: [0.5, 0.5] },
  burst: { ms: [90, 60, 80, 110, 80, 80, 100, 120], at: [0.5, 0.75] },
  beam: { ms: 60, loop: true, at: [0, 0.5] },
  trail: { ms: 80, at: [0.5, 0.5] },
  guard: { ms: [50, 60, 90, 120, 80, 90], at: [0.5, 0.5] },
  heal: { ms: [70, 80, 90, 100, 100, 110], at: [0.5, 0.833] },
  power: { ms: [60, 70, 80, 100, 90, 100], at: [0.5, 0.833] },
  charge: { ms: 80, loop: true, at: [0.5, 0.5] },
  delay: { ms: 120, loop: true, at: [0.5, 0.5] },
  interrupt: { ms: [50, 90, 70, 90], at: [0.5, 0.5] },
  terrain: { ms: [80, 80, 80, 60, 90, 110], at: [0.5, 0.5] },
  faint: { ms: [70, 80, 110, 100, 100, 120], at: [0.5, 0.833] },
  dust: { ms: [60, 70, 80, 90], at: [0.5, 0.75] },
  miss: { ms: [70, 90, 90, 110], at: [0.5, 0.5] },
  status: { ms: 120, loop: true, at: [0.5, 0.5] },
  wave: { ms: 70, loop: true, at: [0.5, 0.5] },
  orb: { ms: 80, loop: true, at: [0.5, 0.5] },
  strike: { ms: [70, 60, 70, 90, 100, 120], at: [0.5, 0.875] }, // (its ground point is (32, 56) of the 64 px frame)
  mark: { ms: 120, loop: true, at: [0.5, 0.65] },
  slash: { ms: [40, 50, 60, 70, 90], at: [0.5, 0.5] },
  burrow: { ms: [70, 80, 90, 110], at: [0.5, 0.75] },
  bosshit: { ms: [60, 70, 80, 90, 100, 110, 120, 130], at: [0.5, 0.6] }, // a raid boss move's own hit (raid.js BOSS_FX)
  bossland: { ms: [70, 70, 80, 90, 100, 110, 120, 130], at: [0.5, 0.75] }, // ...and where it lands
  ...FOE_FX_PLAY, // an Adventure foe move's own landing, hit and flying shot (advfoefx.js, prototype "adv_foe_fx")
};
const STRIKE_FALL = 0.13; // seconds a strike from above takes to fall: it starts this long before its area lands
const SKY = 70;           // px a sky dive rises
const BODY_UP = 22; // a creature's body: this far above its feet
/** A shielded raid boss's colour, by its half-health trick (raid_variants): rgb of the fill, its edge. */
const SHIELD_RGB = { stones: ["122, 90, 166", "rgba(216, 200, 240, .75)"], lanterns: ["234, 79, 54", "rgba(249, 194, 43, .8)"],
  bottle: ["11, 138, 143", "rgba(143, 248, 226, .8)"], copies: ["35, 144, 99", "rgba(205, 223, 108, .75)"], halves: ["98, 85, 101", "rgba(199, 220, 208, .75)"] };
const BOSS_ART_ON = feature("adv_boss_art"); // the bosses' drawn pictures (bossart.js): the Nasnas's reed half wears that rim too
const FOE_ART_ON = feature("adv_foe_art"); // the enemies' own pictures (advfoeart.js): dark ones with a rim on dark ground
const GROUND_WARN = feature("adv_ground_warn"); // where an attack will land the ground itself stirs (groundwarn.js)
const FOE_FX = feature("adv_foe_fx"); // each Adventure foe attack's own effect, not the dusk burst (advfoefx.js)
const RAID_ART_ON = feature("raid_boss_art"); // The Forgetting's drawn pictures and warnings, in raids (raidforget-draw.js)
const RAID_FX = feature("raid_fx"); // each raid boss attack its own animation, in the boss's element (raidfx.js)
const VARIETY = feature("move_variety"); // the more kinds of attack, and areas shown by their art (a prototype)
// How a held move's charge is drawn (prototype slim_moves): "fill", the button's own face fills from its round end; or
// "strip", a strip along its foot that ends inside the curve and the slant. The owner is choosing (2026-12-25): this one
// word switches, and once he has, the other's rules in app.css (.charge-…) go.
const CHARGE_LOOK = "fill";
const FULL_MS = 450; // how long a button that has just filled says so
const MOTION = feature("battle_motion"); // a creature's body moves as it attacks: flips, jumps, spins, rolls (attackmotion.js)
const NEWMOVES = feature("battle_moves_new"); // six attacks that travel a path of their own (pathmoves.js): how their bodies are held
/** Which frame of an effect shows `ms` after it started (frames from..to of its strip), or -1 once a "once" effect is over. */
function frameAt(info, frames, ms, from = 0, to = frames - 1) {
  const n = to - from + 1;
  const each = (i) => (Array.isArray(info.ms) ? info.ms[(from + i) % info.ms.length] : info.ms);
  let total = 0;
  for (let i = 0; i < n; i++) total += each(i);
  let t = info.loop ? ms % total : ms;
  if (t >= total) return -1;
  for (let i = 0; i < n; i++) { t -= each(i); if (t < 0) return from + i; }
  return to;
}

/** The end card's lines about a gym (rules.beatGym's result): the badge, its reward and what opens next. */
function gymLines(gym) {
  if (!gym || !gym.first) return [];
  const leader = leaderById(gym.leader), next = gym.next ? leaderById(gym.next) : null;
  if (!leader) return [];
  const name = (l) => l.name; // a name, the same in every language
  return [
    `${icon("trophy")} ${t("You beat {0}, the {1}!", name(leader), t(leader.title))}`,
    `${icon("coin")} ${t("Champion reward: {0} coins and {1} XP", String(gym.coins), String(gym.xp))}`,
    next ? `${icon("arrow")} ${t("You can face {0} now.", name(next))}` : `${icon("star")} ${t("You have beaten every champion.")}`,
  ];
}

/** The move's own element, or the creature's for a move of "its own element" (none for a plain one). */
const elementOf = (m, f) => (m.own ? f.type : m.element || null);

/**
 * A battle against `theirs`, live. `setup` = { mine, theirs, mode, rule, foeForm, rival } (the fighters
 * from battle.js), `vocab` the learner's words (the questions come from them). A gym battle (gyms-ui.js) also
 * gives `brain` and `quizSeconds` (livebattle.js) and `again`, what "Battle again" opens. A ranked battle between
 * two people (rankedlive.js) gives `net`: the battle comes from it, and so do its steps, answers and controls.
 */
export function runLiveBattle(setup, vocab) {
  const game = getGame();
  // (the Battle screen's choice: the newest 100, all, due for review, a folder; or a folder challenge's words, challenge.js)
  const words = setup.words || battleWordsFor(vocab, game);
  let dict = null; // until the built-in dictionary's list is ready, the wrong answers are the learner's own words
  battleDictionary().then((d) => { dict = d; });
  let asked = [];
  // The right answer's word is said as soon as a choice is made (its own recording, else the card voice).
  // It plays on by itself: the question closes as quickly as it always did. Game sound off: not said.
  const player = snippetPlayer();
  const sayCard = cardSayer(player.playSnippet, { popup: false }); // (never a popup over the play: voiceplay.js)
  const sayAnswer = (q, wrong = false) => {
    const s = appState.status && appState.status.settings;
    if (s && s.game_sound === false) return;
    const v = words.find((w) => String(w.uid || w.id) === q.uid);
    if (v) sayCard(v, answerPart(v, game, { wrong })).catch(() => {}); // (the word, or its sentence: answersay.js; a wrong pick, the sentence with miss_sentence)
  };
  const ask = () => {
    const q = pickQuestion(game, words, Math.random, new Date(), asked, dict);
    if (q) asked = [...asked.slice(-12), q.uid];
    return q;
  };
  // Prototype "battle_aim" (the owner: aim and fire after the right answer; aim with a second finger, the mouse or the
  // right stick, and walk with W A S D or the left stick): the player points their own attacks.
  const AIMING = feature("battle_aim");
  // (the Auto aim / Manual aim switch: applyAim, below)
  const AIM_SWITCH = AIMING && feature("adventure");
  let manualAim = AIM_SWITCH ? aimStyle(game) === "manual" : true;
  // Smaller creatures (prototype "small_battlers"; the owner: "our creatures should be a bit smaller compared to the over
  // world ... this might be good to reflect in battles as well"). The canvas is then as sharp as the screen (`zoom`
  // device pixels per game pixel) and a creature is drawn at a whole number of them per pixel, about two thirds of the
  // zoom, so it stays crisp. Only the drawing: the battle itself (livebattle.js) is the same, on both ranked devices.
  const SMALL = feature("small_battlers");
  const RES = () => (SMALL ? viewport.s || 1 : 1);       // canvas pixels per game pixel
  const BODY = () => (SMALL ? Math.max(1, Math.round((viewport.s || 1) * 2 / 3)) / (viewport.s || 1) : 1); // a creature's size
  // Prototype "battle_race" (the owner: the other side answers too; whoever is first wins; "(rival's name) answered
  // quicker" closes the question at once with the right answer shown and said; out-answered attacks do half damage).
  const RACING = feature("battle_race");
  const NET = setup.net || null; // (a ranked battle against a person on another device)
  // Every battle on Adventure's screen (prototype battle_same; the owner, 2026-12-27): the same bars, picture, line and
  // buttons, half and half on a computer (app.css .lb-same). What differs from one kind to the next is battleform.js's.
  const SAME = feature("battle_same");
  const FORM = formOf(setup);
  const CARDS = SAME && (!NET || !!(NET.raid && NET.ownCards)) && FORM.question === "card"; // a move opens one of the player's own flashcards, as in Adventure (battlecard.js)
  const b = NET ? NET.start({ ask, aim: AIMING })
    : newLiveBattle({ ...setup, map: setup.map || generateMap((Math.random() * 2 ** 32) >>> 0), wordMode: game.battleMode, rand: Math.random, ask, aim: AIMING, race: RACING && !CARDS, ...(CARDS ? { cardMode: true, ...FORM.tune } : {}),
      v2: feature("battle_moves_v2"), breakProps: feature("breakable_props"), // (a battle against a person online keeps its rocks: both devices play the same)
      focus: feature("pve_focus") && !CARDS && (setup.mode === "wild" || setup.mode === "gym") }); // (against the game: no bonus for speed, "I don't know")
  if (CARDS) b.nextHint = Infinity; // (no hint cards to find: there is no question for them to help with)
  const E = NET ? NET.engine : { step, answer, input, fire };
  // A live raid (prototype "raid_live", raidlive.js): up to 8 players against a raid boss. The same screen: the rival
  // is the boss (drawn from its own pictures, game-art/boss/), and the other players' creatures and the boss's danger
  // zones are drawn too. Nothing here changes for any other battle.
  const RAID = !!(NET && NET.raid);
  // Adventure mode (prototype "adventure", adventure-ui.js): a run is a practice raid's way of playing (answers while
  // walking, danger zones), with its own foes, satchels, Waystone and energy shield drawn by adventure-draw.js.
  const ADV = !!(NET && NET.adventure);
  const FAIR = RAID && !ADV && feature("raid_fair"); // (the lights going out in Bottled Storm; the warnings' length is the host's, raidfair.js)
  // A raid's questions don't stop anything (the owner, 2026-12-09: "make the answer section just replace the moves
  // section and still allow the player to move around"): the answers sit where the moves are, and the player walks on.
  // (battle_same: a practice raid asks with the player's own cards, and everything waits)
  const WALK = RAID && !CARDS;
  const viewNow = () => (NET && NET.view ? NET.view() : view(b));
  /** The words of this raid's half-health trick (raid_variants; the word stones otherwise). */
  const trickText = (kind) => TRICK_TEXT[kind || (v && v.raid && v.raid.trick)] || TRICK_TEXT.stones;
  const bossName = () => { const id = RAID && v && v.boss && v.boss.id; const n = id ? raidBossName(id) : ""; return n ? t(n) : ""; };
  // The rebalanced moves (prototype "battle_moves_v2"; in a ranked battle only when both players' apps have them): hold a
  // move's button to make it stronger (the owner, 2026-12-01: "hold to make it stronger"). A tap is the normal version;
  // held for HOLD_S, the button fills and the move goes in its heavy version: about twice the hit, about twice the wait.
  const HOLDING = !!b.v2;
  const CANCEL = feature("cancel_card") && !NET && (["wild", "gym", "rental"].includes(setup.mode) || (SAME && FORM.kind === "friend")); // (prototype: battles against the computer; Adventure has its own, adventure-ui.js)
  const HOLDS = !NET || ADV || (SAME && FORM.pause); // (the battle can be held still: against people it can't; a raid with helpers only, with battle_same)
  const HAND = feature("cards_hand") && feature("papyrus_cards") && (SAME || ADV); // (prototype) the four moves as a fanned hand of cards (cardhand.js; app.css "a hand of cards")
  const SEALS = HAND && ADV && feature("cards_seals"); // (prototype) an attack's upgrades as wax seals on its card (papyruscard.js)
  const STONE = SAME && feature("papyrus_cards") && feature("battle_stone"); // (prototype) carved stone and bronze: stonelook.js, css/stone.css
  const SLIM = SAME || feature("slim_moves"); // (prototype) lower move buttons, the charge drawn inside their outline (app.css "slimmer move buttons")
  let pressing = null;  // {slot, id, at, pointer | key | pad}: an attack's button held down (see press())
  let pressEnded = 0;   // when a finger or the mouse last let go of one
  const map = b.map; // the battle's own copy: terrain moves repaint its tiles
  const W = b.width;
  const H = b.height;
  const viewport = { w: Math.min(W, 480), h: Math.min(H + TOP, 300), s: 1 }; // set by fit()
  const cam = { x: 0, y: -TOP, vx: 0, vy: 0, at: null, ready: false }; // the window's top left, in world px
  let drawn = { x: 0, y: -TOP };  // where the last frame's window was (whole pixels): clicks and labels go through it
  // The arena's light and weather (prototype "hd_lighting", lighting.js; the owner, 2026-11-30: "All the weather and
  // lighting upgrades should be shown during battles too"): outdoor arenas by the hour and the day's weather (this
  // device's clock; a ranked battle between two people from the arena's seed, the same on both screens), the dungeon and
  // the cave by their braziers, torches and crystals. Only the drawing: the battle itself is the same at any setting.
  const ARENA_LIGHTS = arenaLights(map, TILE);
  const LEAFY = new Set(["meadow", "forest", "ruins", "village", "fortress"]); // (arenas with trees about: leaf shadows by day)
  let lightLv = "off", lightLvAt = -1e9, canUp = false, litNow = false, lastTs = -1e9, framePrev = 0;
  const lightLevel = (now) => {
    if (now - lightLvAt > 1000) { lightLvAt = now; lightLv = feature("hd_lighting") ? lightingLevel() : "off"; canUp = feature("hd_lighting") && !!upLevel(); }
    return lightLv;
  };
  const lightWatch = frameWatch();
  /** What a raindrop lands on: rings on water, splashes on the ground, nothing on a wall. */
  const rainSurface = (x, y) => {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows) return null;
    const id = map.tiles[ty * map.cols + tx];
    return id === "shallows" || id === "deep_water" || id === "spring" ? "water" : /wall|fence/.test(id || "") ? null : "ground";
  };

  document.querySelector(".live-wrap")?.remove();
  const el = h(`<div class="live-wrap"><div class="lb">
    <div class="lb-top">
      <div class="lb-card me"><div class="lb-name"><span class="lb-el"></span><span class="lb-who"></span><span class="lb-hungry" hidden></span></div>
        <div class="hud-bar"><i></i></div><div class="lb-pips"></div></div>
      <button type="button" class="ghost icon lb-pause" title="Pause">${lineIcon("pause")}</button>
      <div class="lb-card foe"><div class="lb-name"><span class="lb-who"></span><span class="lb-el"></span></div>
        <div class="hud-bar"><i></i></div><div class="lb-pips"></div></div>
      <button type="button" class="ghost icon lb-exit" title="Leave the battle" aria-label="Leave the battle">${lineIcon("close")}</button>
    </div>
    <div class="lb-stage"><div class="lb-arena"><canvas width="${viewport.w}" height="${viewport.h}"></canvas>
      <div class="lb-walk"><span class="lb-walkkeys" dir="ltr" translate="no" aria-hidden="true"><b>W</b><b>A</b><b>S</b><b>D</b></span><span class="lb-walksay"></span><span class="lb-walkspace" aria-hidden="true" hidden><b></b><span></span></span></div>
      <div class="lb-floats" aria-hidden="true"></div>
      <canvas class="lb-mini" hidden aria-hidden="true"></canvas>
      <div class="lb-banner" hidden></div><span class="lb-combo" hidden></span><span class="lb-hints" hidden></span></div></div>
    <div class="lb-side">
      <div class="lb-groundrow"><div class="lb-ground"></div><button type="button" class="lb-aimtog" hidden></button></div>
      <div class="lb-moves"></div>
      <div class="lb-extra${b.mode === "wild" ? " reserve" : ""}"></div>
    </div>
    <div class="lb-quiz" hidden></div>
    <div class="lb-end" hidden></div>
  </div></div>`);
  document.body.append(el);
  let uncover = () => {};
  const $ = (q) => el.querySelector(q);
  if (SLIM) el.classList.add("slim-moves", `charge-${CHARGE_LOOK}`); // (app.css "slimmer move buttons")
  if (SAME) el.classList.add("lb-same");
  if (HAND) { el.classList.add("cards-hand"); el.style.setProperty("--art-px", `${ART_PX}px`); }
  // (battle_same) the line under the picture, as Adventure's: which battle it is, a raid's tags, the hint cards found
  const lineEl = SAME && !ADV ? h(`<div class="lb-foot adv-foot"><div class="lb-line"><strong></strong></div></div>`) : null;
  if (lineEl) {
    lineEl.querySelector("strong").textContent = t(FORM.line);
    lineEl.firstElementChild.prepend($(".lb-hints"));
    el.querySelector(".lb").append(lineEl);
    $(".lb-arena").append($(".lb-extra")); // (the potion: over the picture's corner, where Adventure's relic is)
    if (!ADV) $(".lb-side").classList.add("no-jump");
  }
  const stone = STONE ? stoneLook(el, { loadImage, calm: () => calm() }) : null; // (before anything is measured: the picture's place is its own)
  const says = STONE ? newSay(el, { free: () => saysRoom() }) : null; // (the notices: stonesay.js)
  if (stone) el.stLay = stone.again; // (papyruscard.js: laid out before a new card is measured)
  if (says) el.stSay = says.show; // (adventure-ui.js and battlecard.js say theirs there too)
  if (STONE) { $(".lb-arena").append($(".lb-ground")); el.dataset.pause = HOLDS ? "yes" : "no"; } // (the ground's tablet lies on the picture)
  // (battle_same) a question's four answers stand where Adventure's card does, beside or under the picture, in its frame
  const DOCKED = SAME && !WALK;
  if (DOCKED) { $(".lb-quiz").classList.add("rp-dock", "lb-choice"); el.append($(".lb-quiz")); }
  // "Press W A S D to move" (walkhint.js): behind the numbers and names that float over the arena
  const walkTip = feature("walk_hint") ? walkHint() : null, walkEl = $(".lb-walk"), finger = matchMedia("(pointer: coarse)");
  // (in a battle with a jump, prototype adv_jump: a wide Space key beside them, which comes and goes for itself)
  let jumpTip = null;
  const spaceToo = () => {
    if (jumpTip || !walkTip) return;
    jumpTip = jumpHint();
    const box = $(".lb-walkspace");
    box.firstElementChild.textContent = t("Space");
    box.lastElementChild.textContent = t("Jump");
    box.hidden = false;
    walkEl.classList.add("two");
    el.lbJumped = (bySpace) => jumpTip.walked(bySpace); // (adventure-ui.js doJump)
    walkEl.setAttribute("role", "note");
    sayWalk([...$(".lb-walkkeys").children].map((k) => k.textContent));
  };
  /** The hint each frame: the four keys, and Space beside them, each while it has something to say. */
  const tipFrame = (dt, can) => {
    if (v.adv && v.adv.jump) spaceToo();
    const walk = walkTip.frame(dt, can), jump = !!jumpTip && jumpTip.frame(dt, can);
    walkEl.classList.toggle("on", walk || jump);
    if (jumpTip && (walk || jump)) { walkEl.classList.toggle("no-walk", !walk); walkEl.classList.toggle("no-jump", !jump); } // (fading out, it stays as it was)
  };
  const sayWalk = (keys) => {
    $(".lb-walksay").textContent = walkSay(t("Press W A S D to move"), keys);
    if (jumpTip) walkEl.setAttribute("aria-label", `${walkSay(t("Press W A S D to move"), keys)}, ${t("Space")}: ${t("Jump")}`); // (one sentence for a screen reader)
    $(".lb-walkkeys").querySelectorAll("b").forEach((b, i) => { b.textContent = keys[i]; });
  };
  sayWalk(WASD);
  if (walkTip) walkKeys().then((keys) => { if (el.isConnected) sayWalk(keys); }); // Z Q S D on a French keyboard
  if (WALK) { $(".lb-side").classList.add("lb-dockside"); $(".lb-side").append($(".lb-quiz")); $(".lb-quiz").classList.add("dock"); }
  if (RAID && !ADV) { // (the owner, picture 46 A: raids are new, marked "Experimental" beside the boss's name)
    const tag = h(`<span class="pill rd-exp"></span>`);
    tag.textContent = t("Experimental");
    tag.title = t("Raids are new. Found a problem?");
    (lineEl ? lineEl.firstElementChild : $(".lb-card.foe .lb-name")).append(tag);
  }
  const canvas = $(".lb-arena canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  // ----- art -----
  const art = new Map(); // file -> image (or null: missing)
  // (a picture that failed every try is asked for again later: loadImage retries it then)
  const want = (file) => { if (!art.has(file)) { art.set(file, undefined); loadImage(file).then((img) => { if (!img) { setTimeout(() => art.delete(file), FORGET_MS + 100); return; } art.set(file, img); if (file.includes("/terrain/")) groundDirty = true; }); } return art.get(file) || null; };
  /** An effect's picture: the new art when it is there, else the older one; with its frame count. */
  const fx = (kind, element = "plain") => {
    if (OWN_FX && kind === "impact" && element === "plain") { const img = want(PLAIN_HIT); if (img) return { img, frames: 6 }; } // (a bodily hit)
    const el2 = element && TYPES[element] ? element : OWN_FX ? fxElement(element) : "spark";
    const img = want(PER_ELEMENT.has(kind) ? `battle/fx/${el2}_${kind}.png` : `battle/fx/${kind}.png`)
      || (FX_OLD[kind] ? want(FX_OLD[kind](el2)) : null);
    return img ? { img, frames: Math.max(1, Math.round(img.width / img.height)) } : null;
  };
  for (const el of Object.keys(TYPES)) for (const k of NEW_FX) fx(k, el);
  fx("burrow");
  if (OWN_FX) want(PLAIN_HIT);
  if (OWN_FX && ADV) for (const f of [CREST.file, LEAP_BURST.file, ...SHARDS]) want(f);
  if (OWN_FX && ADV) for (const b of Object.values(BURSTS)) for (const f of [...b.files, ...(b.small ? b.small.files : [])]) want(f); // (own_effects: ready before a fight begins)
  const fxFiles = new Set(art.keys()); // (the effects: not waited for)
  const ARENA_TERRAIN = new Set([...map.tiles, map.base, "spring", "coals", "mud"]);
  for (const id of [...ARENA_TERRAIN]) if (TERRAIN[id] && TERRAIN[id].under) ARENA_TERRAIN.add(TERRAIN[id].under);
  if (arena.SHEETS && arena.SHEETS.bridge_v && ARENA_TERRAIN.has("bridge")) ARENA_TERRAIN.add("bridge_v");
  if (ARENA_TERRAIN.has("boardwalk")) ARENA_TERRAIN.add("boardwalk_v");
  for (const id of ARENA_TERRAIN) {
    const tr = (arena.SHEETS && arena.SHEETS[id] && { anim: arena.SHEETS[id].anim, art: arena.SHEETS[id] }) || TERRAIN[id];
    if (!tr) continue;
    want(tr.art.edges);
    want(tr.art.fill);
    if (tr.anim) { want(tr.art.edges.replace(".png", "_anim.png")); want(tr.art.fill.replace(".png", "_anim.png")); }
  }
  for (const p of map.props) if (PROPS[p.id] && !pieceFiles(p.id).length) { want(PROPS[p.id].art); if (PROPS[p.id].alt) want(PROPS[p.id].alt); } // (a second picture: the great falls parted)
  for (const id of new Set(map.props.map((p) => p.id))) for (const f of pieceFiles(id)) want(f);
  for (const id of new Set((map.decals || []).map((d) => d.id))) if (arena.DECALS && arena.DECALS[id]) want(arena.DECALS[id].art);
  if (arena.DECALS && arena.DECALS.rubble && (map.secrets || []).length) want(arena.DECALS.rubble.art);
  for (const o of map.ornaments || []) if (ORNAMENTS[o.id]) want(ORNAMENTS[o.id].art);
  for (const r of map.roofs || []) {
    const st = ROOFS[r.style];
    if (st) want(st.sheet || st.image);
    for (const e of r.extras || []) if (ROOF_EXTRAS[e.id]) want(ROOF_EXTRAS[e.id].art);
  }
  if ((map.hazards || []).length) want(HAZARDS.axe.art);
  want("fx/shadow_m.png");
  want("ui/digits.png");
  const NEWPROPS = feature("adv_new_props") && (ADV || feature("new_ground")) ? propsDrawer({ map, want, calm }) : null; // (newprops.js: the same props in new pictures; with new_ground in every fight, not only in Adventure)
  const ADVDRAW = ADV && NET.drawer ? NET.drawer({ ctx, want: (f) => (NEWPROPS && NEWPROPS.swap(f)) || want(f), bossFrame, twin, lumAt: (x, y) => groundLum((tx, ty) => arena.tileAt(map, tx, ty), x, y) }) : null; // (Adventure's own pictures)
  const LOOK = ADV && NET.look ? NET.look() : null; // (prototype adv_light: the area's own look decides its light and weather, advlight.js; null: as before)
  const warmGlow = () => warmAt(LOOK ? LOOK.glow : map && map.glow); // (the look's own share of the glow, else the map's, else all of it)
  const AIR = ADV ? airDrawer({ ctx, want, map, look: LOOK }) : null; // (each area's air: spray, embers, rain, mist ...; advair-draw.js)
  // (a raid boss's version, all four pictures: waited for with the arena, so it never comes in as anything else)
  if (RAID && !ADV) { const first = viewNow(); for (const file of raidSheets(first.foe.id, first.raid && first.raid.look)) want(file); }
  // The arena shows, and the battle starts, only once its ground, props and roofs are all in (render.js sceneGate; the
  // owner, 2026-11-30: scenes "sometimes load in very slowly"), or after HOLD_MS on a network that has gone. A battle
  // against a person on another device runs on regardless (the two must stay in step); only its picture waits.
  const arenaFiles = [...art.keys()].filter((f) => !fxFiles.has(f));
  // (prototype new_ground: every fight's ground as Adventure's new one, softground.js; adv_soft_ground and its two companions: Adventure's alone.
  // A battle against somebody on another device never waits for its ground longer than it did: the two must stay in step)
  const NEWGROUND = feature("new_ground"), SOFTG = typeof arena.drawCorners === "function" && (NEWGROUND || (ADV && feature("adv_soft_ground"))), CALMG = SOFTG && (NEWGROUND || feature("adv_ground_calm")), WATERG = SOFTG && (NEWGROUND || feature("adv_new_water")), WAITS = CALMG && (ADV || !NET);
  const arenaAsked = performance.now();
  const longEnough = (now) => (WAITS ? waitedOut(now, arenaAsked, artStats.came) : now - arenaAsked > HOLD_MS);
  const gate = sceneGate(canvas, WAITS ? longEnough : HOLD_MS);
  if (STONE && WAITS) { arenaFiles.push(STONE_FILE); el.classList.add("st-wait"); } // (its stone as well: until both are there only the line from the story shows)
  let arenaIn = false, rested = false;

  // ----- the ground: drawn once into its own canvas, the moving tiles (water, lava…) every frame -----
  const ground = document.createElement("canvas");
  ground.width = ground.height = 1;
  const wholeGround = () => { if (ground.width !== W || ground.height !== H) { ground.width = W; ground.height = H; } return ground.getContext("2d"); }; // (as large as the map only when it is painted: an Adventure's is 15 MB, and the new ground keeps pieces of its own round the window)
  let groundDirty = true;
  let moving = [];  // [{x, y, layers}] the tiles with a moving layer, from that layer up
  // Two ways the ground can be cut. The "dual grid" (battlemap.drawCorners, with art drawn for it): cells offset by
  // half a tile, each drawn with the mask of its four corners that hold a terrain (NW 1, NE 2, SW 4, SE 8), so shores
  // run diagonally and corners round off. Without it, each tile with the mask of its four sides (drawLayers).
  const DUAL = typeof arena.drawCorners === "function";
  /** Draw one layer of a cell whose top left is at world (x, y). Its tile: `mask` (dual grid) or `variant`; 15 = a middle tile. */
  // A terrain's pictures, worked out once (they were made again for each moving tile of every frame: new objects and
  // names that the garbage collector then had to clear, a stall in the battle now and then): battlemap.SHEETS names
  // them for every layer (a bridge running north-south is "bridge_v"); without it, the terrain's own.
  const terrainArt = new Map();
  function terrainOf(id) {
    let a = terrainArt.get(id);
    if (a === undefined) {
      const sh = arena.SHEETS && arena.SHEETS[id];
      const tr = sh ? { id, anim: !!sh.anim, art: { edges: sh.edges, fill: sh.fill } } : TERRAIN[id];
      a = tr ? { tr, fillAnim: tr.anim ? tr.art.fill.replace(".png", "_anim.png") : null, edgesAnim: tr.anim ? tr.art.edges.replace(".png", "_anim.png") : null } : null;
      terrainArt.set(id, a);
    }
    return a;
  }
  function drawLayer(g, layer, x, y, now) {
    const ta = terrainOf(layer.terrain);
    if (!ta) return;
    const tr = ta.tr;
    const v0 = DUAL ? layer.mask : layer.variant;
    const full = v0 === 15;
    const f = layer.terrain === "spikes" ? spikeFrame(v.time) : Math.floor(now / ANIM_MS) % 4; // (spikes: up when they hurt)
    // Moving ground (battle/terrain/README.md): <id>_anim.png is the edge sheet once per frame side by side,
    // <id>_fill_anim.png a middle tile per row and a frame per column; without them, the plain sheets.
    if (tr.anim) {
      const moving = want(full ? ta.fillAnim : ta.edgesAnim);
      if (moving) {
        if (full) g.drawImage(moving, f * TILE, (layer.fill % Math.max(1, Math.round(moving.height / TILE))) * TILE, TILE, TILE, x, y, TILE, TILE);
        else g.drawImage(moving, f * 4 * TILE + (v0 % 4) * TILE, Math.floor(v0 / 4) * TILE, TILE, TILE, x, y, TILE, TILE);
        return;
      }
    }
    const img = want(full ? tr.art.fill : tr.art.edges);
    if (img) {
      // (a middle-tile strip may hold more than 4: groups of textures for big areas)
      const i = full ? (tr.anim ? f : layer.fill) % Math.max(1, Math.round(img.width / TILE)) : v0;
      const sx = full ? i * TILE : (i % 4) * TILE;
      const sy = full ? 0 : Math.floor(i / 4) * TILE;
      g.drawImage(img, sx, sy, TILE, TILE, x, y, TILE, TILE);
      return;
    }
    // no art yet: a plain colour where the terrain is
    g.fillStyle = PLACEHOLDER[layer.terrain] || PLACEHOLDER[String(layer.terrain).replace(/_v$/, "")] || "#777";
    if (DUAL) { // the quarters whose corner holds it
      const q = TILE / 2;
      if (v0 & 1) g.fillRect(x, y, q, q);
      if (v0 & 2) g.fillRect(x + q, y, q, q);
      if (v0 & 4) g.fillRect(x, y + q, q, q);
      if (v0 & 8) g.fillRect(x + q, y + q, q, q);
    } else { // pulled back from the sides that border something else
      const inset = (bit) => (v0 & bit ? 0 : 3);
      g.fillRect(x + inset(8), y + inset(1), TILE - inset(8) - inset(2), TILE - inset(1) - inset(4));
    }
  }
  let laid = null, laidN = -1; const lies = () => { const n = (map.decals || []).length; if (!laid || n !== laidN) { laid = CALMG ? groundDecals(map) : new Map(); laidN = n; } return laid; };
  const thingFiles = [...new Set([...lies().values()].filter(Boolean).map((n) => n.file))];
  /** The flat things lying on the ground (pebbles, leaves, shells...): map.decals, drawn after the ground. */
  function drawDecals(g, x0 = 0, y0 = 0, w0 = W, h0 = H) {
    const kinds = arena.DECALS || {}, NEWD = lies();
    for (const d of map.decals || []) {
      if (NEWD.has(d)) { // (prototype new_ground: a flower bed or a group of mushrooms where today's small one lay)
        const n = NEWD.get(d), im = n && want(n.file);
        if (im && n.cx + 16 > x0 && n.cx - 16 < x0 + w0 && n.foot > y0 && n.foot - 32 < y0 + h0) g.drawImage(im, n.cx - (im.width >> 1), n.foot - im.height);
        if (!n || im) continue;
      }
      if (d.x >= x0 + w0 || d.y >= y0 + h0 || d.x + 64 <= x0 || d.y + 64 <= y0) continue;
      const info = kinds[d.id];
      const img = info && ((NEWPROPS && NEWPROPS.swap(info.art, d)) || want(info.art));
      if (!img) continue;
      const [w, hgt] = info.size || [16, 16];
      if (d.flip) { g.save(); g.translate(d.x + w, d.y); g.scale(-1, 1); g.drawImage(img, (d.v || 0) * w, 0, w, hgt, 0, 0, w, hgt); g.restore(); }
      else g.drawImage(img, (d.v || 0) * w, 0, w, hgt, d.x, d.y, w, hgt);
    }
  }
  // (prototype adv_soft_ground: the same tiles drawn as one landscape, softground.js; until its pictures are in, and if it ever fails, as below)
  const OWN_PIECES = !RAID || !!ADV; // (a raid's small arena is one picture: the Forgetting reads the land off it)
  const SOFTLY = SOFTG ? softDrawer({ own: OWN_PIECES, map, BM: arena, want, ready: () => artReady(arenaFiles), layer: drawLayer, decals: drawDecals, calm: CALMG, still: calm, water: WATERG ? { calm, theme: !ADV && map.theme === "night" ? "meadow" : map.theme, /* (Mistmere's mist is Mistmere's) */ rain: () => !!((LOOK && NET.sky && NET.sky()) || {}).rain } : null,
    light: () => shownLight(litNow ? skyNow() : null, LOOK ? LOOK.light : map.light, !!(ADVDRAW && ADVDRAW.covered(v))), extra: [...(map.high ? cliffFiles(map.high) : []), ...thingFiles] }) : null;
  const CLEAR = SOFTLY && SOFTLY.clear ? SOFTLY : null; // (prototype adv_ground_calm: lighter rain, a line round whoever is lost against the ground, clearview.js; and the level opens once its ground is in)
  let groundFiles = CLEAR ? null : []; if (CLEAR) setTimeout(() => { groundFiles = closed ? [] : CLEAR.files(); }, 0); // (in a turn of its own: the whole plan of the ground is worked out for it)
  const skyNow = () => (LOOK && NET.sky && NET.sky()) || battleSky(map, { shared: !!NET, hour: hourOf(), rain: rainyOn() });
  const BARE_MS = 20000; let bare = 0, late = false; // (how long the plain colour waits for the new ground's pictures; since when it shows)
  function paintGround(now) {
    if (SOFTLY && SOFTLY.paint(OWN_PIECES ? null : wholeGround())) { miniBase = null; moving = []; groundDirty = false; bare = 0; return; }
    if (CLEAR && !CLEAR.on && !CLEAR.failed && !(bare && now - bare > BARE_MS)) { // (its pictures are still on their way: the ground's plain colour, painted once, never today's tiles for a moment)
      if (!bare) { bare = now; moving = []; }
      groundDirty = false; return;
    }
    if (CLEAR && late && !groundDirty) return; late = true; // (they never came: today's ground, painted once)
    const g = wholeGround();
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    // (under it all the colour beyond the arena's edges, as the window is filled with before the ground: so the window
    // needs that colour only where it shows past the arena, draw())
    g.fillStyle = BEYOND;
    g.fillRect(0, 0, W, H);
    moving = [];
    // the dual grid has one more cell each way, offset by half a tile
    const [nx, ny, off] = DUAL ? [map.cols + 1, map.rows + 1, -TILE / 2] : [map.cols, map.rows, 0];
    for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
      const layers = DUAL ? arena.drawCorners(map, cx, cy) : drawLayers(map, cx, cy);
      const x = cx * TILE + off, y = cy * TILE + off;
      const k = layers.findIndex((l) => TERRAIN[l.terrain] && TERRAIN[l.terrain].anim);
      const still = k < 0 ? layers : layers.slice(0, k);
      for (const l of still) drawLayer(g, l, x, y, now);
      if (k >= 0) moving.push({ x, y, layers: layers.slice(k) });
    }
    drawDecals(g); // (never on water, so the moving tiles drawn over the ground each frame don't hide any)
    groundDirty = false;
  }

  /** The words on a card ("Out of range") made smaller till all of them show: never cut off, and the card stays its size. */
  const saySizes = new Map(); // (each words' size once found, by them and their room: every new measure lays the whole page out again; anew when a font comes in)
  const sayWide = new WeakMap(); // (the room itself, by the card's classes and those changes)
  const sayAsked = new WeakMap(); let sayRooms = 0; // (what was last fitted on each card, and how often the rooms have changed: asking the page for a width lays all of it out again, and a card that rests changes some 17 times a second. The owner, 2026-12-29: "extremely laggy for like 5 seconds")
  function sayFit(btn, cd) {
    const sub = cd.parentElement, said = sub && btn.classList.contains("says") ? `${cd.textContent}|${btn.className}|${sayRooms}` : "";
    if (sayAsked.get(cd) === said) return;
    const up = el.classList.contains("rp-on"), as = `${btn.className}|${sayRooms}|${up}${up ? Math.floor(performance.now() / 500) : ""}`; let kept = sayWide.get(sub);
    if (said && !(kept && kept.as === as)) { kept = { as, w: sub.clientWidth, h: sub.clientHeight }; sayWide.set(sub, kept); } // (under a card the hand isn't there: looked for again twice a second, not every frame)
    const wide = said ? kept.w : 0, text = said ? `${cd.textContent}|${wide}` : "";
    if (said && !wide) sayAsked.delete(cd); else sayAsked.set(cd, said); // (not on screen yet: asked again)
    if (cd.dataset.fit === text) return; cd.dataset.fit = text; cd.style.cssText = "";
    if (!text || !wide) return;
    const key = `${text}|${kept.h}`, had = saySizes.get(key);
    if (had !== undefined) { cd.style.cssText = had; return; }
    sayMeasure(sub, cd); saySizes.set(key, cd.style.cssText);
  }
  function sayMeasure(sub, cd) {
    const full = Math.floor(parseFloat(getComputedStyle(cd).fontSize)), wide = () => cd.scrollWidth > sub.clientWidth, tall = () => cd.offsetHeight > sub.clientHeight || wide();
    cd.style.lineHeight = "1.3"; cd.style.whiteSpace = "nowrap"; cd.style.flex = "none"; cd.style.marginInline = "auto"; // (one line, a little smaller, reads best)
    if (!wide()) return;
    const size = (k) => { cd.style.fontSize = `${k}px`; }; let px = Math.max(9, Math.min(full - 1, Math.ceil((full * sub.clientWidth) / cd.scrollWidth))); // (about there: then a step at a time, down or up)
    size(px); if (wide()) { while (px > 9 && wide()) size(--px); } else { while (px < full - 1) { size(++px); if (wide()) { size(--px); break; } } }
    if (!wide()) return;
    cd.style.whiteSpace = "normal"; cd.style.flex = ""; cd.style.lineHeight = "1"; cd.style.translate = "0 -3px"; for (px = full; px > 7 && tall(); ) cd.style.fontSize = `${--px}px`; // (a long one: two lines)
  }

  // ----- creatures: each pose composed once, then kept -----
  const frames = new Map();
  const poseKey = (side, i, pose) => `${side}|${i}|${pose.anim}|${pose.frame}|${pose.act || ""}|${pose.t || 0}|${pose.eyes}${pose.hit ? `|${pose.hit}` : ""}`;
  /** The player's own creature lights up once as it wins, if it wears the skin for beating the final boss (glass.js). */
  const winFlare = () => { const f = team("me")[v.index.me]; if (f) flareGlass(f.look); };
  function creatureFrame(side, f, i, pose) {
    const key = poseKey(side, i, pose);
    if (!frames.has(key)) { frames.set(key, null); composeCreature(f.look, pose).then((c) => frames.set(key, c)); }
    const got = frames.get(key);
    if (got) return got;
    const prefix = `${side}|${i}|`;
    for (const [k, v] of frames) if (v && k.startsWith(prefix)) return v; // the nearest ready one, until this one is
    return null;
  }
  /** The player's own creature as it is drawn now, for a foe that takes its shape (Adventure's Si'lat): walking, breathing or `still`. */
  function twin(now, moving, still) {
    const i = v.index.me, f = b.mine[i], pose = still ? { anim: "idle", frame: 0, eyes: "open" } : animAt(f.look, moving ? "walk" : "idle", now, 1);
    return { img: creatureFrame("me", f, i, pose), look: f.look, k: BODY(), tall: BODY_UP * 2 };
  }
  const team = (side) => (side === "me" ? b.mine : b.theirs);
  function warmUp(side, i) { // every frame of its walk, wing beat and idle (and the blink) ready before they are needed
    const f = team(side)[i];
    if (!f) return;
    const anims = drawingOf(f.look).anims;
    for (const anim of ["idle", "walk", "fly", "leap", "attack", "uncoil"]) {
      for (let frame = 0; anims[anim] && frame < anims[anim].frames; frame++) creatureFrame(side, f, i, { anim, frame, eyes: "open" });
    }
    creatureFrame(side, f, i, { anim: "idle", frame: 0, eyes: "blink" });
  }

  // ----- what is on the screen besides the world -----
  const effects = [];  // {fx, x, y, t, fps, flip, loop}
  const numbers = [];  // {text, x, y, t, color}
  const trails = [];   // {x, y, t, element}
  let shake = 0;
  // (Adventure's finishing blow, prototype adv_finishers: the picture holds for a moment on contact, then the whole view is
  // knocked the way the blow went and settles; `wind`: the creature gathering itself before it)
  let holdS = 0, kick = null, wind = null, blowT = 0; // (`blowT`: the blows' own clock; it runs on when the last of them ends the fight, and stands still in a hold or a pause)
  let target = null;   // where a click or a finger sent the creature (a small ring there)
  /** Play an effect once at a spot in the world (its anchor goes there); `range` plays only some of its frames. */
  const play = (kind, element, x, y, opts = {}) => { const f = fx(kind, element); if (f) effects.push({ ...f, kind, x, y, t: 0, flip: !!opts.flip, range: opts.range || null, dir: opts.dir || null }); };
  // Waves going out from a point: copies of the element's wave front along an arc (a cone) or all round (a ring),
  // moving out from `from` to `to` px over `dur` seconds.
  const waves = []; // {element, x, y, from, to, a0, a1, full, t, dur}
  const addWaves = (element, x, y, to, { from = 10, a0 = 0, a1 = Math.PI * 2, dur = 0.35 } = {}) =>
    waves.push({ element, x, y, from, to, a0, a1, full: a1 - a0 >= Math.PI * 2 - 1e-6, t: 0, dur });
  const ring = (element, x, y, r, dur = 0.35) => addWaves(element, x, y, r, { dur });
  /** Draw frame `i` of an effect that faces right turned to face `dir`, its anchor on (x, y). */
  function drawTurned(f, kind, i, x, y, dir) {
    const size = f.img.height;
    const [ax, ay] = (FX_INFO[kind] || FX_INFO.impact).at;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (dir.x < 0) ctx.scale(-1, 1);
    ctx.rotate(Math.atan2(dir.y, Math.abs(dir.x)));
    ctx.drawImage(f.img, i * size, 0, size, size, Math.round(-ax * size), Math.round(-ay * size), size, size);
    ctx.restore();
  }
  /** Draw frame `i` of an effect with its anchor on (x, y). */
  function drawFx(f, kind, i, x, y, flip = false) {
    const size = f.img.height;
    const [ax, ay] = (FX_INFO[kind] || FX_INFO.impact).at;
    if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); x = 0; }
    ctx.drawImage(f.img, i * size, 0, size, size, Math.round(x - ax * size), Math.round(y - ay * size), size, size);
    if (flip) ctx.restore();
  }
  const loopFrame = (kind, f, now, from, to) => frameAt(FX_INFO[kind], f.frames, now, from, to);
  const landed = new Set(); // areas and cones whose landing has been shown
  const struck = new Set(); // drops whose strike from above has started
  const mounds = { me: null, foe: null }; // where a burrowing creature last pushed up earth
  const strides = strideWatch(); // (Cuelebre uncoils as it sets off, and coils up as it stops: render.js)
  // A creature's own drawn attack, where it has one (drawnattack.js; the creatures drawn afresh).
  const DRAWN = attackDrawer({ time: () => v.time, calm });
  const hits = hitWatch(); // (a creature drawn afresh lights up as it is hit, now and then: hitlook.js)
  // How each creature's body moves as it attacks (prototypes "battle_motion" and "battle_moves_new", motiondraw.js):
  // only its drawing, started by the battle's own events and read off the battle's own picture, on the battle's clock.
  const MD = MOTION || NEWMOVES ? motionDrawer({ looks: MOTION, play, calm, shakeBy: (k) => { shake = Math.max(shake, k); }, time: () => v.time, index: (side) => v.index[side],
    species: (side) => { const f = team(side)[v.index[side]]; return f ? f.species || (f.look && f.look.species) || null : null; },
    drawn: (side) => { const f = team(side)[v.index[side]]; return !!(f && drawingOf(f.look).anims.attack); },
    ctx, surface: rainSurface, fx: () => v.fx, sky: (y) => (y - drawn.y) / BODY() + 12 }) : null; // (feet just past the top of the view: the whole body is out of sight)
  /** One drawing of a creature's body where it just was (an afterimage), or where it is about to be. */
  function stamp(img, look, g, now) {
    ctx.save();
    ctx.globalAlpha = g.alpha;
    ctx.translate(Math.round(g.x), Math.round(g.y));
    const k = BODY();
    if (k !== 1) ctx.scale(k, k);
    if (g.face < 0) ctx.scale(-1, 1);
    ctx.translate(Math.round(g.dx || 0), -Math.round(g.lift));
    if (g.turn) { ctx.translate(0, -BODY_UP); ctx.rotate(g.turn); ctx.translate(0, BODY_UP); }
    if (g.sx !== 1 || g.sy !== 1) ctx.scale(g.sx, g.sy);
    drawLiving(ctx, img, look, now);
    ctx.restore();
  }
  /** An area or a cone lands: its own art (prototype "move_variety"): waves out along a cone or all round a ring, a
   * strike from above for a drop (started in time already), more bursts across a wide burst. */
  function landing(p) {
    if (!VARIETY) return;
    if (p.kind === "cone") {
      const a = Math.atan2(p.dir.y, p.dir.x);
      addWaves(p.element, p.x, p.y, p.len, { a0: a - p.half, a1: a + p.half, dur: 0.32 });
    } else if (p.form === "ring") ring(p.element, p.x, p.y, p.r);
    else if (p.form === "drop" && !struck.has(p.id)) { struck.add(p.id); play("strike", p.element, p.x, p.y, { range: [2, 5] }); }
    else if (p.form === "burst" && p.r > 34) {
      for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + 0.6; play("burst", p.element, p.x + Math.cos(a) * p.r * 0.5, p.y + Math.sin(a) * p.r * 0.45); }
    }
  }

  // Damage and healing numbers in the game's pixel digits (ui/digits.png: 8x10 glyphs, white), tinted.
  const GLYPHS = "0123456789+-x.,%!?kM";
  const labels = new Map();
  function pixelNumber(text, color) {
    const key = `${text}|${color}`;
    const digits = art.get("ui/digits.png");
    if (!labels.has(key) && digits && [...text].every((ch) => GLYPHS.includes(ch))) {
      const c = document.createElement("canvas");
      c.width = text.length * 6 + 2;
      c.height = 10;
      const g = c.getContext("2d");
      [...text].forEach((ch, i) => g.drawImage(digits, GLYPHS.indexOf(ch) * 8, 0, 8, 10, i * 6 - 1, 0, 8, 10));
      g.globalCompositeOperation = "source-in";
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      labels.set(key, c);
    }
    return labels.get(key) || null;
  }

  // ----- built places: roofs, hidden rooms, things on walls, traps -----
  // A roof covers its building (walls and all) and fades away while a creature is under it, so nobody hides there.
  const roofs = (map.roofs || []).map((r) => ({ ...r, alpha: 1, canvas: null, shadow: null }));
  /** A roof's shadow: its outline in the terrain's see-through shadow colour, drawn 3 px down and right of it (the roof's
   * eaves hide the walls' own shadow), made once. */
  function roofShadow(r, img) {
    if (r.shadow && r.shadow.src === img) return r.shadow.c;
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "rgba(20, 10, 38, .46)";
    g.fillRect(0, 0, c.width, c.height);
    r.shadow = { src: img, c };
    return c;
  }
  /** A sheet roof put together once from its 16x16 pieces (battlemap.ROOFS): ends, middles repeated, rows by roofRows. */
  function roofImage(r) {
    const st = ROOFS[r.style];
    if (!st) return null;
    if (st.image) return want(st.image);
    if (r.canvas) return r.canvas;
    const sheet = want(st.sheet);
    if (!sheet) return null;
    const c = document.createElement("canvas");
    const w = r.w * TILE + 6;
    c.width = w;
    c.height = r.h * TILE;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const { back, front } = roofRows(r.h);
    [0, ...Array(back).fill(1), 2, ...Array(front).fill(3), 4].forEach((row, k) => {
      const y = k * TILE, sy = row * TILE;
      g.drawImage(sheet, 0, sy, TILE, TILE, 0, y, TILE, TILE);
      for (let x = TILE; x < w - TILE; x += TILE) { const cw = Math.min(TILE, w - TILE - x); g.drawImage(sheet, TILE, sy, cw, TILE, x, y, cw, TILE); }
      g.drawImage(sheet, 2 * TILE, sy, TILE, TILE, w - TILE, y, TILE, TILE);
    });
    r.canvas = c;
    return c;
  }
  function drawRoof(r) {
    if (r.alpha < 0.02) return;
    const st = ROOFS[r.style];
    const img = roofImage(r);
    ctx.save();
    ctx.globalAlpha = r.alpha;
    let top;
    if (st && st.image) {
      const bottom = (r.y0 + r.h) * TILE - 10;
      const w = img ? img.width : r.w * TILE + 6, hgt = img ? img.height : r.h * TILE;
      const left = Math.round(r.x0 * TILE + (r.w * TILE - w) / 2);
      top = bottom - hgt;
      if (img) { ctx.drawImage(roofShadow(r, img), left + 3, top + 3); ctx.drawImage(img, left, top); }
      else { ctx.fillStyle = ROOF_COLOUR[r.style] || "#555"; ctx.fillRect(left, top + hgt - r.h * TILE, w, r.h * TILE); }
    } else {
      top = r.y0 * TILE - 10;
      if (img) { ctx.drawImage(roofShadow(r, img), r.x0 * TILE, top + 3); ctx.drawImage(img, r.x0 * TILE - 3, top); }
      else {
        ctx.fillStyle = ROOF_COLOUR[r.style] || "#555";
        ctx.fillRect(r.x0 * TILE - 3, top, r.w * TILE + 6, r.h * TILE);
        ctx.fillStyle = "rgba(0, 0, 0, .25)";
        ctx.fillRect(r.x0 * TILE - 3, top + (1 + roofRows(r.h).back) * TILE + 6, r.w * TILE + 6, 3);
      }
      // a chimney on the back slope, a bell tower or a flag on the ridge
      const ridge = top + (1 + roofRows(r.h).back) * TILE;
      for (const e of r.extras || []) {
        const info = ROOF_EXTRAS[e.id];
        const im = info && want(info.art);
        if (!im) continue;
        const bottom = ridge + info.sit;
        ctx.drawImage(im, Math.round(r.x0 * TILE + e.x * TILE - im.width / 2 + (info.dx || 0)), bottom - im.height);
      }
    }
    ctx.restore();
  }
  // A hidden room is drawn as solid rock until its cracked wall is broken open.
  const secrets = (map.secrets || []).map((sc) => ({ ...sc, alpha: 1 }));
  const secretOpen = (sc) => sc.cracks.some((i) => !(TERRAIN[map.tiles[i]] && TERRAIN[map.tiles[i]].opens));
  function drawSecret(sc) {
    if (sc.alpha < 0.02) return;
    const fill = want(TERRAIN.dungeon_wall.art.fill);
    ctx.save();
    ctx.globalAlpha = sc.alpha;
    for (let y = sc.y0; y < sc.y0 + sc.h; y++) for (let x = sc.x0; x < sc.x0 + sc.w; x++) {
      if (fill) ctx.drawImage(fill, ((x * 7 + y * 13) % 4) * TILE, 0, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
      else { ctx.fillStyle = PLACEHOLDER.dungeon_wall; ctx.fillRect(x * TILE, y * TILE, TILE, TILE); }
    }
    ctx.restore();
  }
  /** Chains, torches, weapons on the walls; the fountain's centrepiece (battlemap.ORNAMENTS). */
  function drawOrnament(o, now) {
    const info = ORNAMENTS[o.id];
    const img = info && want(info.art);
    if (!img) return;
    const [w, hgt] = info.size;
    const f = info.frames > 1 ? Math.floor(now / 140 + (o.x + o.y) / 16) % info.frames : 0;
    ctx.drawImage(img, ((o.v || 0) * info.frames + f) * w, 0, w, hgt, o.x, o.y, w, hgt);
  }
  /** A swinging axe (battlemap.HAZARDS.axe): the frame nearest its angle now, and its shadow sweeping the floor. */
  function drawAxe(hz) {
    const info = HAZARDS.axe;
    const { deg } = axeAngle(hz, v.time);
    const rad = (deg * Math.PI) / 180;
    const low = Math.cos(rad);
    const bx = hz.x + (hz.reach || info.reach) * Math.sin(rad);
    ctx.fillStyle = `rgba(20, 10, 38, ${(0.12 + 0.28 * low).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(bx, hz.y + 2, 6 + 5 * low, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = want(info.art);
    const k = Math.max(0, Math.min(info.frames - 1, Math.round(((deg + info.swing) / (2 * info.swing)) * (info.frames - 1))));
    const [fw, fh] = info.size;
    if (img) { ctx.drawImage(img, k * fw, 0, fw, fh, Math.round(hz.x - info.low[0]), Math.round(hz.y - info.low[1]), fw, fh); return; }
    const L = info.low[1] - info.pivot[1] - 6, px = hz.x, py = hz.y - info.low[1] + info.pivot[1];
    ctx.strokeStyle = "#3e3e4e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + L * Math.sin(rad), py + L * Math.cos(rad));
    ctx.stroke();
    ctx.fillStyle = "#bcbec6";
    ctx.beginPath();
    ctx.arc(px + L * Math.sin(rad), py + L * Math.cos(rad), 7, 0, Math.PI * 2);
    ctx.fill();
  }
  /** Roofs fade while a creature is under them; a hidden room's rock fades once it is open. */
  function fadeCovers(dt) {
    const k = Math.min(1, dt * 8);
    for (const r of roofs) {
      const x0 = r.x0 * TILE, y0 = r.y0 * TILE, x1 = (r.x0 + r.w) * TILE, y1 = (r.y0 + r.h) * TILE;
      const under = ["me", "foe"].some((side) => { const c = v[side]; return c && !(c.fainted && !c.act) && c.x >= x0 && c.x < x1 && c.y >= y0 && c.y < y1; });
      r.alpha += ((under ? 0 : 1) - r.alpha) * k;
    }
    for (const sc of secrets) if (secretOpen(sc)) sc.alpha += (0 - sc.alpha) * Math.min(1, dt * 4);
  }
  let crackHinted = false; // the first time the player's creature comes near a cracked wall, a word on what to do
  function crackHint() {
    if (crackHinted || !secrets.length) return;
    const tx = Math.floor(v.me.x / TILE), ty = Math.floor(v.me.y / TILE);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = tx + dx, y = ty + dy;
      if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) continue;
      const tr = TERRAIN[map.tiles[y * map.cols + x]];
      if (!tr || !tr.opens) continue;
      crackHinted = true;
      banner(device === "touch" ? t("A cracked wall! Tap it to break it open.") : t("A cracked wall! Click it to break it open."), 2600);
      return;
    }
  }

  // ----- drawing a frame -----
  let v = viewNow();
  // (a raid's attacks, prototype "raid_fx": never Adventure's, whose foes have their own)
  const raidElement = () => (v && v.raid ? elementOfVersion(v.raid.boss, v.raid.look) : "dusk");
  const RFX = RAID && !ADV && RAID_FX ? raidFxDrawer({ ctx, calm, art: (move, part) => ownArt(move, part), version: () => (v && v.raid ? `${v.raid.boss}/${v.raid.look}` : ""), element: raidElement }) : null;
  // (a boss whose body comes in parts: raidbody.js; the others keep their one picture)
  const RBODY = RFX ? bodyDrawer({ ctx, want, ramp: () => rampOf(raidElement(), v && v.raid ? `${v.raid.boss}/${v.raid.look}` : "") }) : null;
  // (Adventure's warnings on the ground, prototype "adv_ground_warn": takesZone says which are drawn there and not in drawZones)
  const FORG = RAID && !ADV && RAID_ART_ON && v.raid && v.raid.boss === "forgetting" ? forgettingDrawer({ ctx, want, calm, ground: () => ground, seed: map.seed || 0 }) : null; // (prototype raid_boss_art)
  const RSTRIP = RAID && !ADV && RAID_ART_ON && v.raid && drawsRaid(v.raid.boss) ? raidStrips({ ctx, want, calm, boss: v.raid.boss }) : null; // (the Marid, the Ifrit, the Si'lat: raidstrips-draw.js)
  // (prototype new_ground: on lava and coals a warning wears a dark outline, so a red or orange one is as clear as on grass)
  const hotAt = NEWGROUND ? (x, y) => { const id = map.tiles[(y >> 4) * map.cols + (x >> 4)]; return id === "lava" || id === "coals"; } : null;
  const hotIn = (b) => { if (hotAt) for (let y = b.y0; y <= b.y1; y += 12) for (let x = b.x0; x <= b.x1; x += 12) if (hotAt(x, y)) return true; return false; };
  const darkLine = (w, a = 0.9) => { ctx.save(); ctx.lineWidth = w; ctx.strokeStyle = `rgba(46, 34, 47, ${a})`; ctx.stroke(); ctx.restore(); };
  const GW = ADV && GROUND_WARN ? groundWarner({ ctx, want, calm, hot: hotAt, rim: NEWGROUND, edge: CLEAR ? WARN_EDGE : undefined }) : FORG ? groundWarner({ ctx, want, calm, hot: hotAt, rim: NEWGROUND, takes: (z) => REACTS.has(z.move), quiet: () => !!RFX, as: () => FORG.look() }) : null;
  const ours = (z) => (FORG ? ownsZone(z) : !!GW && takesZone(z));
  // (with those, or in a boss's own place, a warning lies on the ground under every creature, and only its edge shows once more on top, faintly)
  const LAY = OWN_FX && RAID && !ADV ? new Map() : null; // (own_effects, raids: each version's ground for its warnings, raidGround)
  const BELOW = !!LAY || (ADV && (GROUND_WARN || feature("adv_boss_places")));
  let rbody = null;
  let fxAt = 0;
  function draw(now, dt) {
    if (FORG) FORG.update(v, dt, now);
    if (RFX) { RFX.update(FORG ? FORG.rest(v) : v, dt, now - fxAt); fxAt = now; }
    if (groundDirty || (SOFTLY && SOFTLY.waiting)) paintGround(now);
    ctx.setTransform(RES(), 0, 0, RES(), 0, 0);
    if (shake > 0 && calm()) shake = 0; // (less movement asked for on this device: none)
    let kx = 0, ky = 0;
    if (kick) { kick.t += dt; const e = Math.exp(-kick.t / 0.09) * Math.cos(kick.t * 42); kx = Math.round(kick.x * e); ky = Math.round(kick.y * e); if (kick.t > 0.4 || calm()) kick = null; }
    const sx = shake > 0 ? Math.round((Math.random() - 0.5) * 3) : 0;
    const sy = shake > 0 ? Math.round((Math.random() - 0.5) * 2) : 0;
    shake = Math.max(0, shake - dt);
    drawn = windowNow();
    if (kx || ky) { // (never past the map's own edge)
      kx = Math.round(drawn.x - inArena(drawn.x - kx, viewport.w, 0, W));
      ky = Math.round(drawn.y - inArena(drawn.y - ky, viewport.h, floorTop() - TOP, floorFoot()));
    }
    const ox = drawn.x + sx - kx, oy = drawn.y + sy - ky;
    if (SOFTLY && SOFTLY.on && SOFTLY.step({ x: ox, y: oy, w: viewport.w, h: viewport.h }, !arenaIn, thenAt())) miniBase = null;
    ctx.translate(-ox, -oy);
    // only the part of the ground in the window
    const gx = Math.max(0, ox), gy = Math.max(0, oy);
    const gw = Math.min(W, ox + viewport.w) - gx, gh = Math.min(H, oy + viewport.h) - gy;
    // beyond the arena's edges (the ground has that colour under it, paintGround: the window was filled with it all
    // first, a whole pass over the screen's pixels each frame, nearly all of it drawn over at once)
    ctx.fillStyle = BEYOND;
    if (gw > 0 && gh > 0) {
      if (oy < gy) ctx.fillRect(ox, oy, viewport.w, gy - oy);
      if (oy + viewport.h > gy + gh) ctx.fillRect(ox, gy + gh, viewport.w, oy + viewport.h - gy - gh);
      if (ox < gx) ctx.fillRect(ox, gy, gx - ox, gh);
      if (ox + viewport.w > gx + gw) ctx.fillRect(gx + gw, gy, ox + viewport.w - gx - gw, gh);
      if (SOFTLY && SOFTLY.on && OWN_PIECES) SOFTLY.draw(ctx, { x: ox, y: oy, w: viewport.w, h: viewport.h });
      else if (bare && !late) { ctx.fillStyle = PLACEHOLDER[map.base] || BEYOND; ctx.fillRect(gx, gy, Math.min(gw, map.cols * TILE - gx), Math.min(gh, map.rows * TILE - gy)); ctx.fillStyle = BEYOND; }
      else ctx.drawImage(ground, gx, gy, gw, gh, gx, gy, gw, gh);
    } else ctx.fillRect(ox, oy, viewport.w, viewport.h);
    if (SOFTLY && SOFTLY.on) SOFTLY.moving(ctx, { x: ox, y: oy, w: viewport.w, h: viewport.h }, now);
    for (const m of moving) if (m.x >= ox - TILE && m.x <= ox + viewport.w && m.y >= oy - TILE && m.y <= oy + viewport.h) for (const l of m.layers) drawLayer(ctx, l, m.x, m.y, now);
    const seen = (x0, y0, x1, y1) => x1 >= ox && x0 <= ox + viewport.w && y1 >= oy && y0 <= oy + viewport.h;
    for (const o of map.ornaments || []) {
      const info = ORNAMENTS[o.id];
      if (info && !info.stand && seen(o.x, o.y, o.x + info.size[0], o.y + info.size[1])) drawOrnament(o, now);
    }
    fadeCovers(dt);
    crackHint();

    const lv = lightLevel(now);
    litNow = lv !== "off";
    const cardUnder = !!SHOWS && SHOWS.on() && warned() && overWarning(SHOWS.box()); // (never over a warning: where it stands on one it goes under; elsewhere it lies over the dark and the trees, in its own light)
    const joinUnder = !!JOINS && JOINS.on() && warned();
    const othersUnder = !!OTHERS && warned();
    const cardsUnder = () => {
      if (cardUnder) smallCards();
      if (joinUnder) JOINS.draw(ctx);
      if (othersUnder) otherCards();
    };
    const floored = !!(RAID && ADVDRAW && v.adv && v.adv.place); // (a boss's own place lays a floor of its own, Blank Page's white one, and Blank Page lies down on it himself: the cards lie on both, never behind his folds; every warning still lies over them)
    if (!floored) cardsUnder();
    // the Adventure's ground layer (bridges, trails, fairy rings, the tide, the secrets' floors): under everything that
    // stands, lit area or not (in drawMarks it came after the creatures wherever the light was on)
    if (GW && v.adv && v.adv.hazard) v.adv.hazard.reacts = true;
    if (RAID && ADVDRAW) { ADVDRAW.ground(v, now, { x: ox, y: oy, w: viewport.w, h: viewport.h, hidden: !arenaIn }); ADVDRAW.slabs(v, now, seen); if (floored) cardsUnder(); }
    if (LAY && !LAY.size) raidGround(); // (ready before the first attack)
    const inDark = !!LAY && (dim > 0 || !!(v.raid && v.raid.mood === "shrouded"));
    if (BELOW) drawZones(now, "under");
    if (GW) { GW.under([...(v.zones || []), ...dangerZones(v.adv && v.adv.hazard && v.adv.hazard.cues)], zoneView(), now, dimGround()); GW.edges(); }
    if (OWN_FX && ADV) crests(now);
    if (BELOW && v.adv) v.adv.shine = v.adv.glows ? [...shineNow(), ...v.adv.glows] : shineNow(); // (`glows`: what the ground itself lights, bossplace-stair-draw.js)
    if (FORG) FORG.under(v, zoneView(), dimGround());
    if (ADVDRAW && ADVDRAW.marks) { if (v.adv) { v.adv.viewTop = drawn.y; v.adv.cam = { x: cam.x, y: cam.y, at: drawn }; } ADVDRAW.marks(v, now); }
    if ((FOE_ART_ON || BOSS_ART_ON) && ADVDRAW && v.adv) { v.adv.darkBoss = darkHereNow(); v.adv.darkHere = CLEAR && CLEAR.on ? null : v.adv.darkBoss; } // (clearview.js puts its line on the foes itself, never on a boss: those still ask how dark it is)
    if (!litNow) drawMarks(now);

    // Props and creatures, back to front.
    drawThings(now, ox, oy, seen);
    if (AIR && !(v.adv && v.adv.place && v.adv.place.noAir)) AIR.draw(now, calm()); // (prototype adv_boss_places: none of the area's weather inside a lamp, or on the road after)
    if (ADVDRAW && v.adv) v.adv.cardBox = SHOWS && SHOWS.on() && SHOWS.box() ? { ...SHOWS.box(), view: { x: ox, y: oy, w: viewport.w } } : null; // (what a boss writes over your creature keeps clear of its small card)
    if (ADVDRAW) { ADVDRAW.fx(v, now, calm()); ADVDRAW.over(v, now, calm()); } // (darts, the falls' spray; the energy shield, over the creature)
    else if (RAID) focusBubbles(v, now); // (prototype pve_focus: the focus shield round a creature whose card is open)
    if (litNow) lightArena(now, lv, ox, oy);
    else if (LOOK ? UNLIT[LOOK.light] : LIGHT[map.light]) { ctx.fillStyle = LOOK && LOOK.light === "warm" ? warmGlow() : LOOK ? UNLIT[LOOK.light] : LIGHT[map.light]; ctx.fillRect(ox, oy, viewport.w, viewport.h); }
    if (SHOWS && SHOWS.on() && !cardUnder) smallCards();
    if (OTHERS && !othersUnder) otherCards();
    if (JOINS && !joinUnder) JOINS.draw(ctx);
    if (SOFTLY && SOFTLY.on) SOFTLY.glow(ctx, litNow ? glowNow : 0); // (the moon on the water, over the dark)
    if (RAID && v.raid && v.raid.mood === "shrouded") { shroud(); if (inDark || !litNow) drawZones(now, inDark ? "all" : undefined); } // (its warnings stay seen in the dark)
    else if (FAIR && dimOut(dt) && (inDark || !litNow)) drawZones(now, inDark ? "all" : undefined);
    if (LAY && !litNow) drawZones(now); else // (raids have no Adventure drawer)
    if (BELOW && !litNow && !ADVDRAW.covered(v)) drawZones(now); // (the edges, over the creatures)
    if (ADVDRAW && !litNow && ADVDRAW.covered(v)) { ADVDRAW.warnings(v, now); drawZones(now); } // (a grotto's dark and Mistmere's fog never hide a warning, lighting on or off)
    if (litNow) drawMarks(now);
    if (RFX) { const view = zoneView(); RFX.over(view); drawRims(view); }
    if (FORG) FORG.over(v, zoneView());
    drawStanding();
    if (RAID) drawArrow(now); // (in the world, before the effects end on the screen's own grid)
    if (ADVDRAW && ADVDRAW.finish) ADVDRAW.finish.top(blowT += dt);
    if (ADVDRAW) isleMark(now);
    if (ADVDRAW && v.adv) ADVDRAW.bright(v, now, { x: ox, y: oy, w: viewport.w, h: viewport.h }); // (a word read out on its way: gold, never darkened)
    drawEffects(now, dt);
    if (SEALS && SHOWS) SHOWS.stamps(ctx, want);
    if (RAID) paintFog();
  }

  // ----- an attack's card as a small one over the creature (prototype papyrus_cards; papyruscard.js) -----
  fineCards(STONE); // (one pixel size on the stone screen)
  if (feature("papyrus_cards")) loadCards(loadImage);
  const MAGIC = feature("card_words") && feature("card_magic"); // a heavy attack's flashcard looks it (cardstrong.js)
  const WORDS = HAND && STONE && feature("card_marks") && feature("card_words"); // what a press asks, in words (cardwords.js)
  const SHOWS = feature("papyrus_cards") && (CARDS || ADV) ? newCardShow({
    name: WORDS ? (q) => () => headOf(b.quiz || q, { adv: ADV, name: q && q.move ? t(moveById(q.move).name) : "" }) : (q) => (q && q.move ? t(moveById(q.move).name) : ""),
    ...(WORDS && MAGIC ? { strong: (q) => borderOf(q, { adv: ADV, element: (moveEls.find((x) => q && x.id === q.move) || {}).element || "" }) } : {}),
    back: () => (backsOn() ? wornBack(getGame()).art : ""),
    quiz: () => b.quiz, calm, sound: sfx, pads: onPadInput, morph: HAND && feature("cards_morph") ? newMorph({ pads: onPadInput }) : null,
    element: (q) => { const e = q && moveEls.find((x) => x.id === q.move); return (e && e.element) || ""; },
    glow: (q) => { const e = q && moveEls.find((x) => x.id === q.move), m = b.mine[v.index.me]; return (e && e.element) || (q && m && m.type) || ""; },
    pic: (q) => { const e = q && moveEls.find((x) => x.id === q.move); return q && q.move ? pictureFor(moveById(q.move), (e && e.element) || "") : ""; },
    button: (q) => { const e = q && moveEls.find((x) => x.id === q.move); return e ? e.btn.querySelector(".lh-card") || e.btn : null; },
    sizeNow: (over) => (STONE ? (over ? BODY() : FINE_BY) : cardSize()), // (stone: the card over the head in the creature's own pixels, the foe's and the joined ones in the ground's)
    screenOf: (at) => { const r = canvas.getBoundingClientRect(); return { x: r.left + ((at.x - drawn.x) / viewport.w) * r.width, y: r.top + ((at.y - drawn.y) / viewport.h) * r.height, px: r.width / viewport.w }; },
    worldOf: (p) => toWorld({ clientX: p.x, clientY: p.y }),
    ...(SEALS ? { seals: (q) => upsOf(q && q.move).map((id) => ({ img: sealFile(id), dot: WAX_DOT[id] || "dusk", hits: !itemById(id).up.cd })), sealRow: (q) => waxRow(upsOf(q && q.move), true) } : {}),
  }) : null;
  // ----- wax seals (prototype cards_seals): the upgrades of an attack, on its card in the hand, on the big one and on the small one -----
  const upsOf = (move) => { const s = move && v.moves.find((x) => x.id === move); return (s && s.ups) || []; };
  const WAX_DOT = { lead_sinker: "stone", coiled_spring: "spark", lamp_oil: "ember", fish_hook: "tide" }; // (each upgrade's own wax)
  const sealFile = (id) => shownFile(`adventure/items/${iconOf(id)}.png`);
  const sealsSay = (ups) => ups.map((id) => `${t(itemById(id).name)}: ${t(itemById(id).text)}`).join("\n");
  /** The row of seals; `ask`: on the big card, where the world waits, a tap on it says what they do. */
  function waxRow(ups, ask = false) {
    const { shown, more } = sealsOf(ups);
    if (!shown.length) return null;
    if (!ask) { // (on a card in the hand: three small drops of wax by the picture's edge)
      const drops = h(`<span class="lb-ups pc-wax"></span>`);
      for (const id of shown) { const d = h(`<i class="pc-dot"></i>`); d.dataset.part = `waxdot_${WAX_DOT[id] || "dusk"}`; d.style.backgroundImage = partUrl(d.dataset.part); drops.append(d); }
      if (more) drops.append(h(`<b class="pc-more">+${more}</b>`));
      drops.title = sealsSay(ups);
      return drops;
    }
    const row = h(`<button type="button" class="pc-seals"></button>`);
    for (const id of shown) { const s = h(`<i class="pc-seal"><img alt=""></i>`), im = s.firstChild; im.src = `game-art/${sealFile(id)}`; im.alt = t(itemById(id).name); row.append(s); }
    if (more) row.append(h(`<b class="pc-more">+${more}</b>`));
    row.title = sealsSay(ups);
    row.addEventListener("click", (e) => { e.stopPropagation(); sealNote(ups, 3500); });
    return row;
  }
  const noteEl = SEALS ? h(`<div class="pc-note" role="status" dir="auto" hidden></div>`) : null;
  let noteTimer = 0;
  if (noteEl) $(".lb-arena").append(noteEl);
  /** What an attack's seals do, over the foot of the picture, for `ms` (0: until told otherwise). */
  function sealNote(ups, ms = 0) {
    if (!noteEl) return;
    clearTimeout(noteTimer);
    noteEl.hidden = !(ups && ups.length);
    if (noteEl.hidden) return;
    noteEl.textContent = sealsSay(ups);
    if (ms) noteTimer = setTimeout(() => { noteEl.hidden = true; }, ms);
  }
  let askTimer = 0;
  /** A card is held (cardhand.js `lift`): a moment later its seals are explained, as long as the finger stays. */
  function askSeals(list) {
    if (!SEALS) return;
    clearTimeout(askTimer);
    if (!list.length) { if (!noteEl.hidden) sealNote(upsOf(noteEl.dataset.move), 1500); return; }
    const m = moveEls[list[list.length - 1]];
    askTimer = setTimeout(() => { noteEl.dataset.move = m.id || ""; sealNote(upsOf(m.id)); }, 250);
  }
  /** Whom the creature is up against now (Adventure: the foe in the bar), as the screen has it. */
  const foeById = (id) => (v && v.adv && v.adv.foes && v.adv.foes.find((f) => f.id === id)) || null;
  const foeNow = () => (v.adv && v.adv.foes && v.adv.foes.find((f) => f.engaged)) || v.foe || null;
  const cardSize = (fine) => (fine ? BODY() : artPx(viewport.s || 1, window.devicePixelRatio || 1) / (viewport.s || 1)); // (world pixels to one of a small card's: the creature's own where that art is there, overcard.js)
  /** What the small card keeps clear of: its own creature, the foes' heads with their bars and marks, the others' names and
   *  bars, and the small map. */
  function cardOff(top) {
    const own = { x: v.me.x - 12, y: top, w: 24, h: Math.max(24, v.me.y - top) };
    const more = (v.allies || []).filter((a) => !a.fainted).map((a) => ({ x: a.x - 24, y: a.y - 56, w: 48, h: 36 }));
    const m = !mini.hidden && mini.offsetWidth ? mini.getBoundingClientRect() : null;
    if (m) { const a = toWorld({ clientX: m.left, clientY: m.top }), z = toWorld({ clientX: m.right, clientY: m.bottom }); more.push({ x: a.x - 2, y: a.y - 2, w: z.x - a.x + 4, h: z.y - a.y + 4 }); }
    const foes = ADVDRAW && ADVDRAW.headOf ? (v.adv.foes || []).map((f) => { const h = ADVDRAW.headOf(f, performance.now()); const up = f.worn ? 26 : 0; return h && { x: h.mid - 38, y: h.y - 12 - up, w: 60, h: 40 + up }; }) /* (worn down: its skull and arrow too) */.filter(Boolean) : [];
    if (!foes.length && v.foe) foes.push({ x: v.foe.x - 16, y: v.foe.y - 44, w: 32, h: 40 });
    return [own, ...foes, ...more];
  }
  // The cards this device doesn't deal, once that art is there for every element: the others' in a group raid, both sides' in a match.
  const OTHERS = feature("papyrus_cards") && hasEvery() ? newOvers({ calm }) : null;
  const spots = new Map(); // who -> how far from over its head its card stands
  function otherCards() {
    const k = BODY(), list = [], view = { x: drawn.x, y: drawn.y, w: viewport.w, h: viewport.h }, w = (OVER.w + 2 * OVER.glow) * k, h = (OVER.h + 2 * OVER.glow) * k;
    const add = (id, c, top, open, element) => list.push({ id, open, acts: !!(c.act && c.act.kind !== "hurt") || !!c.charging, element, me: { x: c.x, y: c.y }, place: () => {
      const foot = Math.max(view.y + h + 2, top - OVER.gap * k), s = clearSpot(c.x, foot, w, h, view, cardOff(v.me.y - 40).concat({ x: c.x - 12, y: top, w: 24, h: c.y - top }), spots.get(id));
      spots.set(id, s);
      return { x: Math.max(view.x + w / 2, Math.min(view.x + view.w - w / 2, c.x + s.dx)), y: foot + s.dy };
    } });
    for (const a of v.allies || []) if (!a.fainted) add(`ally:${a.id}`, a, a.y - 56, a.focus > 0, a.type || "");
    if (!SHOWS) for (const side of ["me", "foe"]) if (!RAID && !v[side].fainted) {
      const q = v.quiz && v.quiz.side === side && v.quiz, i = v.index[side], m = q && q.move && moveById(q.move);
      add(side, v[side], v[side].y - headTop(team(side)[i], i) * k, !!q, m && !m.own && m.element ? m.element : v[side].type);
    }
    if (list.length || OTHERS.on()) OTHERS.draw(ctx, list, k);
  }
  const JOINS = ADV && !(WORDS && MAGIC) && feature("cards_join") && feature("papyrus_cards") ? newJoins({ calm }) : null; // (prototype) a chain effect's two halves close over the foe (cardjoin.js)
  const tops = new Map(); // a creature's look -> how high the topmost row of its picture is over its feet, and how far before its middle that row's own is
  const headTop = (f, i) => headAt(f, i).up;
  function headAt(f, i) {
    if (!f) return { up: 40, on: 0 };
    if (!tops.has(f.look)) {
      const img = creatureFrame("me", f, i, animAt(f.look, "idle", 0, 0));
      if (!img) return { up: 40, on: 0 };
      let row = 0, on = 0;
      try {
        const d = img.getContext("2d").getImageData(0, 0, img.width, img.height).data, full = (y) => Array.from({ length: img.width }, (_, x) => x).filter((x) => d[(y * img.width + x) * 4 + 3] > 0);
        while (row < img.height - 1 && !full(row).length) row++;
        const line = full(row);
        if (line.length) on = Math.round(((line[0] + line[line.length - 1] + 1) / 2 - img.width / 2) * (FRAME / img.width));
      } catch { row = 0; }
      tops.set(f.look, { up: FRAME * (1 - row / img.height), on });
    }
    return tops.get(f.look);
  }
  /** (battle_stone) How many px at the picture's foot are free for a notice while a card is open: under the creature; none while anything warns. */
  function saysRoom() {
    if (!v || !viewport.h || warned() || el.classList.contains("has-team")) return 0; // (a group raid has its shield there)
    return Math.max(0, ((drawn.y + viewport.h - v.me.y - 4) * $(".lb-arena").clientHeight) / viewport.h);
  }
  function smallCards() {
    const i = v.index.me, k = BODY(), head = headAt(team("me")[i], i), top = v.me.y - head.up * k;
    SHOWS.draw(ctx, { x: v.me.x, head: v.me.x + head.on * k * (v.me.face < 0 ? -1 : 1), top, mid: v.me.y - BODY_UP * k, foot: v.me.y }, { x: drawn.x, y: drawn.y, w: viewport.w, h: viewport.h, off: cardOff(top) });
  }
  /** Whether anything warns of a blow now, anywhere: a mark on the ground, a wind-up, a boss about. */
  const warned = () => (v.zones || []).some((z) => !z.landed && !z.heal) || !!v.foe.charging || v.fx.some((p) => p.warn && p.side !== "me")
    || !!(v.adv && ((v.adv.foes || []).some((f) => !f.hidden && (f.act || f.boss || f.guardian)) || (v.adv.hazard && dangerZones(v.adv.hazard.cues).length)));

  /** Whether a warning may lie where the small card stands (`box` {x, y, w, h}, world; null: it isn't known yet). */
  function overWarning(box) {
    if (!box || v.foe.charging || v.fx.some((p) => p.warn && p.side !== "me") || (v.adv && ((v.adv.foes || []).some((f) => !f.hidden && (f.boss || f.guardian)) || (v.adv.hazard && dangerZones(v.adv.hazard.cues).length)))) return true;
    const view = zoneView();
    return (v.zones || []).some((z) => {
      if (z.landed || z.heal) return false;
      if (z.kind === "chain") return true;
      ctx.save(); ctx.beginPath(); zonePath(z, true, 0, view);
      const m = ctx.getTransform();
      let on = false;
      for (let i = 0; i <= 4 && !on; i++) for (let j = 0; j <= 5 && !on; j++) { const x = box.x + (box.w * i) / 4, y = box.y + (box.h * j) / 5; on = ctx.isPointInPath(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f); }
      ctx.restore();
      return on;
    });
  }

  /** The marks on the ground: where something is about to land (a wind-up, a beam or an area warning: gold yours, red
   * theirs), the aim, the target ring. */
  function drawMarks(now) {
    const pulse = 0.22 + 0.16 * Math.sin(now / 110);
    if (MD) MD.ground(v); // (prototype "battle_motion": the crack a burrowing creature leaves in the ground)
    if (RAID) { drawFog(now); if (ADVDRAW) ADVDRAW.warnings(v, now); drawZones(now); drawStoneRings(now); }
    const moveEl = (side, id) => { const m = moveById(id); return m.own ? v[side].type : m.element || null; };
    for (const side of ["me", "foe"]) {
      const c = v[side].charging;
      if (c && c.area) warnShape(side, c.area, pulse + (side === "foe" ? 0.08 : 0), false, moveEl(side, c.move));
      const trip = v[side].air || v[side].under; // a sky dive or a burrow: where it will come down (a sky orb's hop: nowhere)
      if (trip && trip.r > 0) warnShape(side, { x: trip.to.x, y: trip.to.y, r: trip.r }, pulse + 0.1, false, v[side].type);
    }
    for (const p of v.fx) {
      if (p.warn && p.kind !== "projectile") warnShape(p.side, p, 0.18 + 0.3 * (p.t || 0), false, p.element);
      else if (p.kind === "area" || p.kind === "cone") warnShape(p.side, p, 0.3 * (1 - (p.t || 0)), false, null); // as it lands: the shape it hit, fading
      if (p.kind === "area" && p.form === "drop" && p.warn && !struck.has(p.id) && (1 - (p.t || 0)) * (p.warnS || 0) <= STRIKE_FALL) {
        struck.add(p.id); // a strike called down from above: it falls so as to hit the ground as the area lands
        play("strike", p.element, p.x, p.y);
      }
      if (!p.warn && (p.kind === "area" || p.kind === "cone") && !landed.has(p.id)) { landed.add(p.id); landing(p); }
    }
    if (AIMING && v.aiming) { // the aim moment: where the move will land if it goes now, pulsing
      warnShape("me", v.aiming.area, 0.45 + 0.15 * Math.sin(now / 80), true, moveEl("me", v.aiming.move));
      if (v.aim) drawCrosshair(v.aim, now, true);
    } else if (AIMING && v.aim && (!b.quiz || WALK) && !v.me.fainted) drawCrosshair(v.aim, now, false);
    if (target) {
      ctx.strokeStyle = "rgba(255, 255, 255, .7)";
      ctx.beginPath();
      ctx.ellipse(target.x, target.y, 5 + Math.sin(now / 120), 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (const p of (v.adv && v.adv.jump && v.adv.jump.way) || []) { // (Adventure, prototype adv_jump: where the way there jumps, a dotted arc from the take-off to a small ring where it lands)
        const up = Math.min(p.y, p.to.y) - 26, thin = ctx.lineWidth;
        for (const [wide, ink] of [[4, "rgba(14, 11, 22, .6)"], [2, "rgba(255, 255, 255, .95)"]]) { // (white on a dark edge: it reads in rain, on grass and on snow)
          ctx.lineWidth = wide;
          ctx.strokeStyle = ink;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.quadraticCurveTo((p.x + p.to.x) / 2, up, p.to.x, p.to.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.ellipse(p.to.x, p.to.y, 6, 3.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.lineWidth = thin;
      }
    }
  }

  /** Whether what lies on the ground is darkened after it is drawn: by the light map, the plain tint, or a cave's dark or a fog. */
  function dimGround() {
    if (ADVDRAW && ADVDRAW.covered(v)) return true;
    if (litNow) { const sky = (LOOK && NET.sky && NET.sky()) || battleSky(map, { shared: !!NET, hour: hourOf(), rain: rainyOn() }); return sky.indoor || nightShare(sky.hour) > 0.3; }
    return ["night", "dark", "dim", "purple"].includes(LOOK ? LOOK.light : map.light);
  }
  /** In the dark: the light each warning throws, and one on every enemy that is about to strike, so it is always seen. */
  function shineNow() {
    const out = GW ? GW.lights() : [];
    for (const z of v.zones || []) if (!z.landed && !z.waiting && !z.heal && z.kind !== "chain" && !ours(z)) for (const l of glowOf(z)) out.push({ ...l, k: Math.min(1, z.t / 0.25) });
    for (const f of v.adv.foes || []) if (!f.hidden && !f.leaving && f.act && f.act.move && (takesMove(f.act.move) || f.guardian || f.boss)) out.push({ x: f.x, y: f.y - (f.boss ? 50 : 18), r: f.boss ? 110 : 46, k: Math.min(1, (f.act.t || 0) * 5) });
    return out;
  }
  function darkHereNow() {
    const at = (tx, ty) => arena.tileAt(map, tx, ty), veil = !!(v.adv.hazard && v.adv.hazard.dark);
    let night = null;
    if (litNow) { const sky = (LOOK && NET.sky && NET.sky()) || battleSky(map, { shared: !!NET, hour: hourOf(), rain: false }); night = sky.indoor ? 1 : nightShare(sky.hour); }
    return (x, y) => darkGround(at, x, y, { night, light: LOOK ? LOOK.light : map.light, veil });
  }
  /** The arena lit (lightArena's light map over all that stands in it, the lamps' halos, the rain, the finish), each
   * creature with a soft light of its own so neither is ever lost in the dark. */
  let glowNow = 0; // (how dark it is, 0 to 1)
  function lightArena(now, lv, ox, oy) {
    const sky = (LOOK && NET.sky && NET.sky()) || battleSky(map, { shared: !!NET, hour: hourOf(), rain: rainyOn() });
    const share = sky.indoor ? 1 : nightShare(sky.hour), k = sky.indoor ? 1 : Math.min(1, darkAt(sky.hour) / NIGHT_DARK);
    glowNow = sky.indoor ? 0.45 : share; // (in a cave the water shines less: it must not draw the map in the dark)
    // (indoors every lamp is lit and the glow is at its strongest: softer and smaller there, so the room isn't blown out)
    const kk = sky.indoor ? 0.45 : k, rr = sky.indoor ? 0.8 : 1;
    const lamps = kk > 0 ? ARENA_LIGHTS.map(([x, y, r, a, gy, rgb]) => [x, y, r * rr, a * kk, gy, rgb]) : [];
    const own = share > 0.05 ? ["me", "foe"].filter((sd) => !v[sd].fainted).map((sd) => [Math.round(v[sd].x), Math.round(v[sd].y) - 12, 34, 0.5 * share, undefined, [255, 240, 220]]) : [];
    // a raid trick's lit lanterns, and the Marid's bottle as it seals, light the ground round them like the torches (raid_variants)
    const glow = Math.max(kk, share), bt = v.raid && v.raid.bottle;
    const props = RAID && glow > 0.05 ? (v.stones || []).flatMap((st) => st.kind === "lanterns" && st.lit ? [[st.x, st.y - 22, 46, 0.9 * glow, undefined, [255, 214, 140]]]
      : st.kind === "bottle" && bt && bt.n ? [[st.x, st.y - 14, 26 + 20 * Math.min(1, bt.n / Math.max(1, bt.need)), 0.8 * glow, undefined, [120, 240, 210]]] : []) : [];
    // (prototype adv_light: in the dark an area's other foes and its loose letters get a small light too, as the two creatures have: adventure-ui.js)
    const more = NET && NET.lights && share > 0.05 ? NET.lights(v, share) : [];
    if (BELOW && share > 0.05 && v.adv) for (const l of v.adv.shine || []) if (l.k > 0) more.push([Math.round(l.x), Math.round(l.y), Math.round(l.r), 0.66 * l.k * share, undefined, l.rgb || [235, 235, 245]]);
    else if (GW && FORG && share > 0.05) for (const l of [...GW.lights(), ...FORG.lights(v)]) if (l.k > 0) more.push([Math.round(l.x), Math.round(l.y), Math.round(l.r), 0.66 * l.k * share, undefined, [235, 235, 245]]);
    if (CLEAR && share > 0.05) { own.splice(0, own.length, ...nightGlow(own)); more.splice(0, more.length, ...nightGlow(more)); }
    lightMap(ctx, { w: viewport.w, h: viewport.h, cam: ox, camY: oy, hour: sky.hour, lights: [...lamps, ...own, ...props, ...more], share, rain: sky.rain, now, calm: calm(), lv,
      ambient: sky.ambient || (CLEAR && sky.rain ? rainLight(sky.hour) : null), leafMode: LEAFY.has(map.theme) ? "all" : "none", pop: false }); // (no "pop" or glow pass in a battle: its canvas can be the screen's own pixels, four times the village's)
    if ((LOOK ? LOOK.light : map.light) === "warm") { ctx.fillStyle = warmGlow(); ctx.fillRect(ox, oy, viewport.w, viewport.h); } // (the volcano's glow)
    if (sky.rain) (CLEAR ? clearRain : rainShade)(ctx, ox, oy, viewport.w, viewport.h);
    if (lamps.length) halos(ctx, lamps, 1);
    if (sky.rain) rainDrops(ctx, null, ox, oy, viewport.w, viewport.h, now, { surface: rainSurface, lights: lamps, dark: CLEAR ? Math.max(share, RAIN_DROPS) : share });
    // (no lens fringe or soft top edge in a battle: a creature at the edge of the view stays sharp)
    lightFinish(ctx, { hour: sky.hour, share, cam: ox, camY: oy, now, calm: calm(), rain: sky.rain, lv, px: RES(), lens: false, worldH: H, particles: !sky.indoor, glow: false, haze: CLEAR && sky.rain ? RAIN_HAZE : 1 });
  }

  // Prototype "breakable_props": a rock, a tree, a crate an attack broke. It shakes, bursts into its bits and is gone,
  // leaving a few on the ground. Its own break strip (battle/terrain/break_<family>.png, frames of BREAK_PX, the foot at
  // the bottom) once the asset chat has drawn it; until then the prop's own picture shakes, squashes and fades.
  const breaking = [];
  const BREAK_S = 0.45, BREAK_PX = 48;
  const BREAK_BITS = { stone: "rubble", crystal: "pebbles", wood: "twigs", plant: "leaves" };
  const BREAK_EL = { stone: "stone", crystal: "dusk", wood: "grove", plant: "grove" };
  const BREAK_RGB = { stone: ["#7f708a", "#4b3d44"], crystal: ["#a884f3", "#fbb954"], wood: ["#a2442a", "#c7dcd0"], plant: ["#5daf8d", "#3e8948"] };
  function drawBreaking(k, now) {
    const s = (now - k.at) / 1000, u = Math.min(1, s / BREAK_S);
    const strip = want(`battle/terrain/${k.strip || `break_${k.family}`}.png`); // (its own, the pink crystal's, or its family's)
    if (strip && strip.height >= BREAK_PX) {
      const n = Math.max(1, Math.floor(strip.width / BREAK_PX)), i = Math.min(n - 1, Math.floor(u * n));
      ctx.drawImage(strip, i * BREAK_PX, 0, BREAK_PX, BREAK_PX, Math.round(k.x - BREAK_PX / 2), k.y - BREAK_PX, BREAK_PX, BREAK_PX);
      return;
    }
    const info = PROPS[k.id], own = (NEWPROPS && NEWPROPS.picture({ id: k.id, x: k.x / TILE - k.w / 2, y: k.y / TILE - 1, w: k.w })) || (pieceOf(k.id) && want(pieceOf(k.id).file)), img = own || (info && want(info.art));
    if (img) { // shake (a fifth of the time), then squash down into the ground and fade
      const fw = own ? img.width : img.width / ((info.frames || 1) * (info.variants || 1));
      const jig = calm() || u > 0.25 ? 0 : (Math.floor(s * 33) % 2 ? 1 : -1);
      const sq = u <= 0.25 ? 1 : 1 - (u - 0.25) / 0.75;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, sq * 1.4));
      ctx.translate(Math.round(k.x) + jig, k.y);
      if (k.flip) ctx.scale(-1, 1);
      ctx.scale(1 + (1 - sq) * 0.25, Math.max(0.05, sq));
      ctx.drawImage(img, own ? 0 : k.cell * fw, 0, fw, img.height, -Math.round(fw / 2), -img.height, fw, img.height);
      ctx.restore();
    }
    if (calm() || u <= 0.2) return; // the bits fly out (a few pixels in the family's colours, the same way each time)
    const [c1, c2] = BREAK_RGB[k.family] || BREAK_RGB.stone;
    const b = (u - 0.2) / 0.8;
    for (let i = 0; i < 8; i++) {
      const ang = Math.PI * (1.05 + (i / 7) * 0.9) + ((k.seed >> i) & 1) * 0.15, sp = 14 + ((k.seed >> (i + 3)) & 7) * 2;
      const px = k.x + Math.cos(ang) * sp * b, py = k.y - Math.min(18, k.h * 0.4) + Math.sin(ang) * sp * b + 26 * b * b;
      ctx.globalAlpha = 1 - b * 0.7;
      ctx.fillStyle = i % 3 ? c1 : c2;
      ctx.fillRect(Math.round(px), Math.round(py), i % 2 ? 2 : 1, 2);
    }
    ctx.globalAlpha = 1;
  }

  /** Props and creatures, back to front. (Each thing a kept slot, {y, k: what it is, o: it}, not a new function a
   * frame: the same things in the same order, a stable sort by y as before.) */
  const things = [], slots = [];
  const byY = (a, c) => a.y - c.y;
  /** The props in and near the window (a big area has a thousand): looked for anew when it has moved on, or the props changed. */
  const NEAR_PX = 48; let nearOf = null, nearN = 0, nearAt = null, nearList = [];
  function propsNear(ox, oy) {
    if (nearOf === map.props && nearN === map.props.length && nearAt && Math.abs(ox - nearAt.x) <= NEAR_PX && Math.abs(oy - nearAt.y) <= NEAR_PX && nearAt.w === viewport.w && nearAt.h === viewport.h) return nearList;
    nearOf = map.props; nearN = map.props.length; nearAt = { x: ox, y: oy, w: viewport.w, h: viewport.h };
    nearList = map.props.filter((p) => { const px = p.x * TILE, py = (p.y + 1) * TILE; return !(px > ox + viewport.w + 32 + NEAR_PX || px + p.w * TILE < ox - 32 - NEAR_PX || py < oy - NEAR_PX || py - Math.max(80, (PROPS[p.id] && PROPS[p.id].size[1]) || 0) > oy + viewport.h + NEAR_PX); });
    return nearList;
  }
  // The magic shield (prototype magic_shield, magicshield.js): the dome round whoever answers a card in its shield's
  // seconds, or guards; its two layers are things of their own, just behind and just before the creature.
  const DOMES = feature("magic_shield") ? magicShields({ want, calm }) : null;
  const domeSize = sizesOf(drawingOf);
  const guards = (c) => !!c.statuses && c.statuses.some((s) => s.id === "guard");
  const NOT_WORN = { on: false, left: 0 };
  let domesAsked = "", worn = NOT_WORN; // (worn: the words' windows' shield, readWindows)
  function domes(now, put) {
    const adv = v.adv, tell = (who, c, look, on, hit = false, right = false) => { const type = c.type || (look && look.type); DOMES.tell(who, { on, element: type, size: on ? domeSize(look) : "", hit, right }, now); if (DOMES.shows(who, now)) { put(c.y - 0.01, 17, { who, c }); put(c.y + 0.01, 18, { who, c }); } };
    const cardOpen = !RAID && !b.cardLive && !!(v.quiz && v.quiz.card && v.quiz.side === "me"); // (alone, the world stands still round an open card: nothing can hit it)
    const mine = team("me"), f = mine[v.index.me], key = mine.map((q) => q.type).join(); if (domesAsked !== key) { domesAsked = key; for (const q of mine) DOMES.ahead(q.type, domeSize(q.look)); }
    if (f) tell("me", v.me, f.look, !v.me.fainted && (v.focus > 0 || cardOpen || worn.on || guards(v.me) || !!(adv && (adv.shield || adv.focus > 0 || adv.shell))), !!(adv && adv.ripple), !!(adv && adv.ripple && adv.ripple.right));
    const foe = !RAID && !ADV && team("foe")[v.index.foe]; if (foe) tell("foe", v.foe, foe.look, !v.foe.fainted && guards(v.foe));
    if (RAID) for (const a of v.allies || []) if (!a.out) tell(`ally:${a.id}`, a, a.look, !a.fainted && a.focus > 0);
  }
  function drawThings(now, ox, oy, seen) {
    let n = 0;
    const put = (y, k, o) => { const t = slots[n] || (slots[n] = { y: 0, k: 0, o: null }); const at = o === "me" ? v.me : o === "foe" ? v.foe : o; t.y = at && at.sortY !== undefined ? at.sortY + y - at.y : y; t.k = k; t.o = o; things[n++] = t; }; // (`sortY`: shown higher or lower than where it is, on Adventure's stairs)
    for (const p of propsNear(ox, oy)) {
      const px = p.x * TILE, py = (p.y + 1) * TILE;
      if (px > ox + viewport.w + 32 || px + p.w * TILE < ox - 32 || py < oy || py - Math.max(80, (PROPS[p.id] && PROPS[p.id].size[1]) || 0) > oy + viewport.h) continue; // out of the window
      if (secrets.some((sc) => !secretOpen(sc) && p.x >= sc.x0 && p.x < sc.x0 + sc.w && p.y >= sc.y0 && p.y < sc.y0 + sc.h)) continue; // (a tall one would peek over the rock)
      put(py, 0, p);
    }
    for (const p of v.pickups || []) if (seen(p.x - 12, p.y - 32, p.x + 12, p.y + 4)) put(p.y, 1, p);
    put(v.me.y, 2, "me");
    put(v.foe.y, 2, "foe");
    if (DOMES) domes(now, put);
    if (RAID) for (const a of v.allies || []) if (!a.out && seen(a.x - 24, a.y - 64, a.x + 24, a.y + 8)) put(a.y, 8, a);
    if (RAID) for (const st of v.stones || []) if (seen(st.x - 40, st.y - 80, st.x + 40, st.y + 4)) put(st.y, 9, st); // (a shadow or a half: the boss's size)
    if (ADVDRAW) ADVDRAW.things(v, put, seen);
    for (const o of map.ornaments || []) {
      const info = ORNAMENTS[o.id];
      if (info && info.stand && seen(o.x, o.y, o.x + info.size[0], o.y + info.size[1])) put(o.y + info.size[1], 3, o);
    }
    for (const r of roofs) if (r.alpha >= 0.02 && seen(r.x0 * TILE - 16, r.y0 * TILE - 64, (r.x0 + r.w) * TILE + 16, (r.y0 + r.h) * TILE)) put((r.y0 + r.h) * TILE - 1, 4, r);
    for (const sc of secrets) if (sc.alpha >= 0.02 && seen(sc.x0 * TILE, sc.y0 * TILE, (sc.x0 + sc.w) * TILE, (sc.y0 + sc.h) * TILE)) put((sc.y0 + sc.h) * TILE + 1, 5, sc);
    for (const hz of v.traps || []) if (seen(hz.x - 64, hz.y - 64, hz.x + 64, hz.y + 8)) put(hz.y + 1, 6, hz);
    for (const p of v.fx) if (!p.warn) put(p.y + (p.kind === "area" ? 0 : 2), 7, p);
    for (let i = breaking.length - 1; i >= 0; i--) if (now - breaking[i].at > BREAK_S * 1000 + 100) breaking.splice(i, 1); else put(breaking[i].y, 14, breaking[i]);
    things.length = n;
    things.sort(byY);
    const one = (th) => {
      const at = th.o === "me" ? v.me : th.o === "foe" ? v.foe : th.o;
      if (!at || !at.cut) { draw1(th); return; }
      ctx.save(); // (going down Adventure's stairs: under this line the floor's edge hides it)
      ctx.beginPath(); ctx.rect(ox - 8, oy - 200, viewport.w + 16, at.cut - oy + 200); ctx.clip();
      draw1(th);
      ctx.restore();
    };
    const draw1 = (th) => {
      const o = th.o;
      switch (th.k) {
        case 0: drawProp(o, now); break;
        case 1: drawPickup(o, now); break;
        case 2: drawCreature(o, now); break;
        case 3: drawOrnament(o, now); break;
        case 4: drawRoof(o); break;
        case 5: drawSecret(o); break;
        case 6: drawAxe(o); break;
        case 8: drawAlly(o, now); break;
        case 9: drawStone(o, now); break;
        case 10: case 11: case 12: case 13: case 15: ADVDRAW.drawThing(th.k, o, now, v); break; // (Adventure: foes, things, drops, paper nests)
        case 14: drawBreaking(o, now); break;
        case 17: case 18: DOMES.draw(ctx, o.who, th.k === 17 ? "back" : "front", o.c.x, o.c.y, now, { k: BODY() }); break;
        default: drawFlying(o, now);
      }
    };
    if (SOFTLY && SOFTLY.on) SOFTLY.things(ctx, v, things, one, now, { x: ox, y: oy, w: viewport.w, h: viewport.h }); // (prototype adv_new_water: what wades; else each in turn)
    else for (const th of things) one(th);
  }

  /** A boss's own burst out of the ground (ownfx.js BURSTS); false once it is over. Less movement asked for: its fullest picture alone. */
  function drawBurst(e) {
    const b = e.burst; let ms = e.t * 1000, k = 0;
    while (k < b.frames.length && ms >= b.frames[k][1]) ms -= b.frames[k++][1];
    if (k >= b.frames.length) return false;
    const still = calm() ? b.still ?? b.frames.reduce((m, f) => (f[1] > m[1] ? f : m))[0] : b.frames[k][0];
    for (const f of b.files) { const img = want(f); if (img) ctx.drawImage(img, still * b.w, e.row * b.h, b.w, b.h, Math.round(e.x) - b.at[0], Math.round(e.y) - b.at[1], b.w, b.h); }
    return true;
  }
  /** Where an attack lands with own_effects: what ownfx.js says for it, in its own element; nothing for one with a picture of its own. */
  function landOwn(ev) {
    const row = attackRow(ev.move), el = fxElement(lookNameOf(ev.move) || ev.element || (bossMove(ev.move) || {}).element), z = (v.zones || []).find((o) => o.id === ev.id) || { kind: "circle", x: ev.x, y: ev.y, r: 16 };
    const land = bossArt(ev.move, "land");
    if (land) { effects.push({ ...land, kind: "bossland", x: ev.x, y: ev.y, t: 0 }); return; }
    if (row && (row.burst === "drawn" || row.burst === "wave")) return;
    const own = row && BURSTS[row.burst], ready = own && own.files.every((f) => want(f));
    const body = ((v.adv && v.adv.foes) || []).find((f) => (f.boss || f.guardian) && !f.hidden && !f.leaving), over = (p) => !!body && Math.abs(p.x - body.x) < 58 && p.y > body.y - 90 && p.y < body.y + 4; // (never over the boss itself: there the ground alone shows it)
    if (ready) (z.kind === "circle" && z.r > 34 ? [3.6, 5.8, 1.57].map((a) => ({ x: z.x + Math.cos(a) * z.r * 0.6, y: z.y + Math.sin(a) * z.r * 0.6 })) : burstSpots(z, el, zoneView())).filter((p) => !over(p)).forEach((p, i) => effects.push({ burst: p.small && own.small && want(own.small.files[0]) ? { ...own, ...own.small } : own, kind: "own", x: p.x, y: p.y, t: -0.04 * i, row: (i + Math.abs(Math.round(z.x))) % own.rows }));
    else if (z.kind === "safe") { const f = fx("burst", el); if (f) for (const p of fxSpots(z).slice(0, 8)) effects.push({ ...f, kind: "burst", x: p.x, y: p.y, t: -p.delay }); }
    else {
      if (GW && !own && takesMove(ev.move)) return; // (groundwarn.js bursts it out of the ground)
      play("burst", el, ev.x, ev.y);
    }
  }

  /** Effects over the world: trails, hits, waves, the numbers (over the light: never darkened). */
  function drawEffects(now, dt) {
    if (SHOTS) SHOTS.rest(ctx, now); // (a shot that has hit, or is spent: its burst)
    for (let i = trails.length - 1; i >= 0; i--) {
      const tr = trails[i];
      tr.t += dt;
      const f = fx("trail", tr.element);
      const k = f ? frameAt(FX_INFO.trail, f.frames, tr.t * 1000) : -1;
      if (k < 0) { trails.splice(i, 1); continue; }
      drawFx(f, "trail", k, tr.x, tr.y);
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      e.t += dt;
      if (e.burst) { if (e.t >= 0 && !drawBurst(e)) effects.splice(i, 1); continue; }
      if (e.t < 0) continue; // (waiting its turn: a foe effect's burst racing along a line)
      const info = FX_INFO[e.kind] || FX_INFO.impact;
      const [from, to] = e.range || [0, e.frames - 1];
      const k = frameAt({ ...info, loop: false }, e.frames, e.t * 1000, Math.min(from, e.frames - 1), Math.min(to, e.frames - 1));
      if (k < 0) { effects.splice(i, 1); continue; }
      if (e.dir) drawTurned(e, e.kind, k, e.x, e.y, e.dir);
      else drawFx(e, e.kind, k, e.x, e.y, e.flip);
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.t += dt;
      if (w.t < 0) continue; // (waiting its turn)
      const k = w.t / w.dur;
      const f = fx("wave", w.element);
      if (k >= 1 || !f) { waves.splice(i, 1); continue; }
      const r = w.from + (w.to - w.from) * (1 - (1 - k) ** 2); // fast, then easing out
      const n = Math.max(w.full ? 8 : 3, Math.round(((w.a1 - w.a0) * r) / 15));
      const frame = loopFrame("wave", f, w.t * 1000);
      if (k > 0.7) ctx.globalAlpha = Math.max(0, (1 - k) / 0.3);
      for (let j = 0; j < n; j++) {
        const a = w.full ? w.a0 + (j / n) * Math.PI * 2 : w.a0 + ((w.a1 - w.a0) * (j + 0.5)) / n;
        drawTurned(f, "wave", frame, w.x + Math.cos(a) * r, w.y + Math.sin(a) * r - 6, { x: Math.cos(a), y: Math.sin(a) });
      }
      ctx.globalAlpha = 1;
    }
    for (let i = numbers.length - 1; i >= 0; i--) {
      const n = numbers[i];
      n.t += dt;
      if (n.t > 0.9) { numbers.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - (n.t / 0.9) ** 2;
      const label = pixelNumber(n.text, n.color);
      const dark = label && pixelNumber(n.text, "#1b1420");
      const lx = Math.round(n.x - (label ? label.width / 2 : 0)), ly = Math.round(n.y - n.t * 24 - 9);
      if (label && dark && n.big) { const w = label.width * 2, X = Math.round(n.x - label.width); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2]]) ctx.drawImage(dark, X + i, ly - 10 + j, w, 20); ctx.drawImage(label, X, ly - 10, w, 20); } // (what a boss's own trick did to it: twice the size)
      else if (label && dark) { if (n.face) faceBy(ctx, n.face, lx - 20, ly - 3); ctx.drawImage(dark, lx + 1, ly + 1); ctx.drawImage(label, lx, ly); }
      else { ctx.font = "bold 10px monospace"; ctx.textAlign = "center"; ctx.fillStyle = n.color; ctx.fillText(n.text, n.x, ly + 9); }
      ctx.globalAlpha = 1;
    }
    const signNow = warnSign(v.zones, v.me, (x, y) => x > drawn.x + 8 && x < drawn.x + viewport.w - 8 && y > drawn.y + 8 && y < drawn.y + viewport.h);
    if (GW) warnOver(now); // (last in the world: no creature and no effect hides where an attack will land)
    ctx.setTransform(RES(), 0, 0, RES(), 0, 0);
    const led = !!(v.adv && v.adv.sign && v.adv.sign.on && drawWay(ctx, want, v.adv.sign, v.me, { x: drawn.x, y: drawn.y, w: viewport.w, h: viewport.h }, wayOpts(now))); // (prototype way_arrow; Chris, 2026-12-30: one arrow at a time, so an enemy's waits meanwhile)
    const red = led ? null : drawRivalPointer(now);
    if (signNow) { const q = clearOf(signNow, v.me); chevrons(ctx, q.x - drawn.x, q.y - drawn.y - bob(now), CHEVRON.warn); } // (something comes down from above there; a jump does not dodge it)
    if (v.adv && v.adv.hint && v.adv.hint.point) hintArrow(ctx, v.adv.hint, drawn, viewport, now, v.me, !!signNow); // (a boss that needs its trick: advtrick.js)
  }
  function warnOver(now) {
    GW.over(now);
    for (const z of v.zones || []) if (!z.landed && !z.waiting && ours(z)) { ctx.save(); ctx.beginPath(); zonePath(z, true, 0, zoneView()); zoneSigns(z, now, 0.6); ctx.restore(); }
  }

  /** The rival out of the window: an arrow at the window's edge pointing to it, with its element. */
  function drawRivalPointer(now) {
    const to = v.adv && v.adv.place && v.adv.place.arrow; if (to === "none" || (to && v.adv.sign && !v.adv.sign.out)) return; // (prototype way_arrow: the way in has its own mark, never this bare arrowhead) (prototypes tide_walk, walk_in_ways: to the open way, or nothing while it opens)
    const f = to ? { x: to.x, y: to.y + 20, way: true } : (v.adv && v.adv.guarded && v.adv.guarded.foe) || v.foe; // (beside a watched cage: its nearest guard)
    if (!f || (f.fainted && !f.act) || f.waiting || onIsle()) return; // (on the leviathan's island isleMark says where it is)
    const px = f.x - drawn.x, py = f.y - 20 - drawn.y;
    if (px > -6 && px < viewport.w + 6 && py > -30 && py < viewport.h + 20) return; // it can be seen
    const m = 16;
    const cx = viewport.w / 2, cy = viewport.h / 2;
    const dx = px - cx, dy = py - cy;
    const k = Math.min((cx - m) / Math.max(1e-6, Math.abs(dx)), (cy - m) / Math.max(1e-6, Math.abs(dy)));
    const ax = Math.round(cx + dx * k), ay = Math.round(cy + dy * k);
    const a = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a);
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now / 160);
    ctx.fillStyle = f.way ? "#fbb954" : "#ff5a5a"; // (gold: the way on)
    ctx.strokeStyle = "#1b1420";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -7);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 7);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    const el2 = !f.way && want(`icon/type_${f.type}.png`);
    if (el2) ctx.drawImage(el2, Math.round(ax - Math.cos(a) * 15 - 8), Math.round(ay - Math.sin(a) * 15 - 8), 16, 16);
    return { x: ax, y: ay };
  }

  // ----- the minimap: the whole arena, a pixel or two per tile, both creatures and the camera's window -----
  const mini = $(".lb-mini");
  const miniCtx = mini.getContext("2d");
  const bigMap = feature("map_tap") ? mapTap({ arena: $(".lb-arena"), mini, picture: canvas, card: () => !!(b.quiz || (NET && NET.sealed && NET.sealed())) }) : null;
  const MINI = 2; // canvas px per tile
  // Adventure's floors (prototype adv_floors, advfloors.js): an area with floors is one tall sheet, floor under floor
  // with a band of wall between. The window and the minimap keep to the floor the creature is on (`floorNow`: its rows,
  // {y0, rows}; null in every other arena, where all below is as it always was).
  let floorNow = map.floors ? map.floors[0] : null;
  const floorTop = () => (floorNow && floorNow.y0 ? floorNow.y0 * TILE : 0), floorFoot = () => (floorNow ? (floorNow.y0 + floorNow.rows) * TILE : H);
  mini.width = map.cols * MINI;
  mini.height = (floorNow ? floorNow.rows : map.rows) * MINI;
  let boxAt = -1e9, boxNow = null;
  /** Where the little map lies on the picture, in shares of it, or null; asked of the page twice a second. */
  const wayOpts = (now) => ({ now, calm: calm(), box: miniBox(now), others: [v.me, ...(v.adv.foes || []).filter((f) => !f.hidden)].map((q) => ({ x: q.x - drawn.x, y: q.y - 16 - drawn.y })) });
  const miniBox = (now) => {
    if (now - boxAt < 500) return boxNow;
    boxAt = now;
    const m = mini.hidden ? null : mini.getBoundingClientRect(), c = m && m.width ? ctx.canvas.getBoundingClientRect() : null;
    boxNow = c && c.width ? { x: (m.left - c.left) / c.width, y: (m.top - c.top) / c.height, w: m.width / c.width, h: m.height / c.height } : null;
    return boxNow;
  };
  let mapSign = null; // (the mark of the way to the boss, wayarrow-draw.js)
  let miniBase = null; // the terrain, drawn once (again after a terrain move)
  /** Something under the small map that the player must see or press: their creature, or a thing to use (bigmap.js). */
  let mapGives = false;
  function underMap() {
    const box = bigMap && bigMap.box(); if (!box || !ADV || !v.adv) return false;
    const view = { x: drawn.x, y: drawn.y, w: viewport.w, h: viewport.h }, on = (q, more = 0) => mapUnder(q, box, view, more + (mapGives ? 6 : 0)), WELL = -26; // (a thing or a foe: its middle well under the map; at its edge it can be tapped beside it)
    return on(v.me) || (v.adv.foes || []).some((q) => !q.hidden && !q.leaving && !(q.show && q.show.asleep) && on(q, WELL)) || (v.adv.things || []).some((q) => !q.secret && !q.hidden && !q.open && !q.gone && on(q, WELL));
  }
  function paintMini() {
    // only when the camera moves at all; and not while the fog is up, as it could cover a patch's word in its corner
    const show = (W > viewport.w + 1 || H + TOP > viewport.h + 1) && !(RAID && v.meaning) && !(floorNow && floorNow.noMini) && !(v.adv && ((v.adv.place && v.adv.place.room && (bigMap || v.adv.place.room.id === "isle")) || (bigMap && v.adv.guardian != null && (v.adv.foes || []).some((f) => f.id === v.adv.guardian && !f.leaving)))); // (prototype adv_boss_places: none on the road, where it lay over a sign's word)
    if (bigMap) { mapGives = underMap(); bigMap.frame(show, { gives: mapGives }); } else mini.hidden = !show;
    if (!show) return;
    if (!miniBase) {
      miniBase = document.createElement("canvas");
      miniBase.width = mini.width;
      miniBase.height = mini.height;
      const g = miniBase.getContext("2d");
      const hidden = new Set();
      for (const sc of secrets) if (!secretOpen(sc)) for (let y = sc.y0; y < sc.y0 + sc.h; y++) for (let x = sc.x0; x < sc.x0 + sc.w; x++) hidden.add(y * map.cols + x);
      const r0 = floorNow ? floorNow.y0 : 0, r1 = floorNow ? r0 + floorNow.rows : map.rows; // (the creature's floor only)
      for (let ty = r0; ty < r1; ty++) for (let tx = 0; tx < map.cols; tx++) {
        const id = hidden.has(ty * map.cols + tx) ? "dungeon_wall" : map.tiles[ty * map.cols + tx];
        g.fillStyle = map.propTiles && map.propTiles[ty * map.cols + tx] ? "#241e2e" : (SOFTLY && SOFTLY.mini(id)) || (!PLACEHOLDER[id] && feature("adv_boss_places") && TERRAIN[id] && PLACEHOLDER[TERRAIN[id].stands]) || PLACEHOLDER[id] || (feature("adv_starts") && PLACEHOLDER[TERRAIN[id] && TERRAIN[id].stands]) || "#777"; // (an area's own ground, advareas registerGround: its stand-in's colour; behind the starting areas' switch until the owner says, as it changes the public shore's mini-map too)
        g.fillRect(tx * MINI, (ty - r0) * MINI, MINI, MINI);
        const hk = map.high ? map.high.kind[ty * map.cols + tx] : 0; // (Adventure's hills, prototype adv_high_ground: a lighter top, a dark cliff round it)
        if (hk) { g.fillStyle = hk === 2 || hk === 3 ? "#3e3546" : "rgba(255, 255, 255, 0.3)"; g.fillRect(tx * MINI, (ty - r0) * MINI, MINI, MINI); }
      }
      // (and the ways up them: each stair a pale notch through the cliff's dark line, advheight.js stepMarks)
      if (map.high && ADVDRAW && ADVDRAW.mapSteps) { g.fillStyle = "#fbff86"; for (const m of ADVDRAW.mapSteps(map.high)) g.fillRect(m.x * MINI, (m.y - r0) * MINI, m.w * MINI, m.h * MINI); }
    }
    miniCtx.setTransform(1, 0, 0, 1, 0, 0);
    miniCtx.clearRect(0, 0, mini.width, mini.height);
    miniCtx.drawImage(miniBase, 0, 0);
    if (floorNow && floorNow.y0) miniCtx.translate(0, -floorNow.y0 * MINI); // (what follows is drawn at its place on the sheet: a lower floor's is moved up into the picture, another floor's falls outside it)
    const k = MINI / TILE;
    miniCtx.strokeStyle = "rgba(255, 255, 255, .85)";
    miniCtx.lineWidth = 1;
    miniCtx.strokeRect(Math.round(drawn.x * k) + 0.5, Math.round(Math.max(floorTop(), drawn.y) * k) + 0.5, Math.round(viewport.w * k) - 1, Math.round(Math.min(viewport.h, viewport.h + drawn.y - floorTop()) * k) - 1);
    const dot = (c, color) => { if (!c || (c.fainted && !c.act)) return; miniCtx.fillStyle = "#1b1420"; miniCtx.fillRect(Math.round(c.x * k) - 3, Math.round(c.y * k) - 3, 6, 6); miniCtx.fillStyle = color; miniCtx.fillRect(Math.round(c.x * k) - 2, Math.round(c.y * k) - 2, 4, 4); };
    for (const p of v.pickups || []) { // hint cards lying about
      miniCtx.fillStyle = "#1b1420";
      miniCtx.fillRect(Math.round(p.x * k) - 2, Math.round(p.y * k) - 2, 5, 5);
      miniCtx.fillStyle = "#ffd54a";
      miniCtx.fillRect(Math.round(p.x * k) - 1, Math.round(p.y * k) - 1, 3, 3);
    }
    if (!ADV) dot(v.foe, "#ff5a5a");
    if (ADVDRAW) { const dots = ADVDRAW.mapDots(v); mapSign = null; for (const p of dots) if (p.sign) mapSign = p.sign; else dot(p, p.c); }
    if (RAID) for (const a of v.allies || []) if (!a.out) dot(a, "#7dd3fc");
    dot(v.me, "#7fd3ff");
    miniCtx.setTransform(1, 0, 0, 1, 0, 0);
    if (!mapSign) return; // (last, over all else; the big map has a mark and a name of its own: bigMark)
    const opts = { w: mini.width, h: mini.height, y0: floorNow ? floorNow.y0 * MINI : 0, now: performance.now(), calm: calm() };
    if (bigMap && bigMap.isOpen()) bigMap.paint(mini, (g, px) => markWay(g, want, mapSign, k, { ...opts, size: Math.max(1, Math.round(1.2 / px)) }), mapSign.boss ? t(mapSign.name || "") : t("The way on"));
    markWay(miniCtx, want, mapSign, k, { ...opts, size: Math.max(1, Math.round(mini.width / (parseFloat(mini.style.width) || mini.width))) }); // (the small one is shown at half its size)
  }

  /** While the fog is up (a raid's "stand on the meaning"), the window holds still on my four patches, with all of them
   * and their words clear of the question box (the owner, on a phone: "the question covers the top location and its
   * word"). The box sits at the top of the arena; at the bottom when the top can't leave room (the patches by the map's
   * top edge); and just under the arena, over the ground's line, when the arena is too short for the box and the patches
   * both (a small phone). Chosen once for each fog, so it doesn't jump about. My creature is kept in the window too,
   * when that still leaves every patch in it. Returns the window's top left, in world px. */
  let fogPlace = { id: null, at: "top" };
  function fogFrame(m, clampTo) {
    const arena = $(".lb-arena"), box = $(".lb-fog");
    const k = arena.clientHeight / viewport.h || 1; // (screen px for each world px)
    const boxH = box && !box.hidden ? box.offsetHeight : 40;
    const keep = (boxH + 8 + 6) / k; // the box, its gap from the edge, and a little air
    const me = v.me, sx = m.spots.map((p) => p.x), sy = m.spots.map((p) => p.y);
    // (a word stands over its patch: paintFog)
    const spots = { top: Math.min(...sy) - 14 - 26 / k, bottom: Math.max(...sy) + 12, left: Math.min(...sx), right: Math.max(...sx) };
    const withMe = { top: Math.min(spots.top, me.y - 34), bottom: Math.max(spots.bottom, me.y + 6), left: Math.min(spots.left, me.x), right: Math.max(spots.right, me.x) };
    // where the window's top may go: the camera's own limits, and those that keep every word out from under the box
    const lo = -TOP, hi = Math.max(lo, H - viewport.h), fits = H + TOP <= viewport.h;
    const c = lo + (H + TOP - viewport.h) / 2; // (the whole map in the window: it stays centred there)
    const range = (sp, at) => [sp.bottom - viewport.h + (at === "low" ? keep : 0), sp.top - (at === "top" ? keep : 0)];
    const room = (sp, at) => { const [a, b] = range(sp, at); return fits ? Math.min(b - c, c - a) : Math.min(b, hi) - Math.max(a, lo); };
    if (fogPlace.id !== m.id) {
      const below = arena.getBoundingClientRect().bottom + 4 + boxH <= window.innerHeight; // (room under the arena on the screen)
      const at = room(spots, "top") >= 0 ? "top" : room(spots, "low") >= 0 ? "low" : below && room(spots, "under") >= 0 ? "under"
        : room(spots, "low") > room(spots, "top") ? "low" : "top";
      fogPlace = { id: m.id, at };
    }
    const sp = room(withMe, fogPlace.at) >= 0 ? withMe : spots;
    const [a, b] = range(sp, fogPlace.at);
    return { x: clampTo((sp.left + sp.right) / 2 - viewport.w / 2, viewport.w, 0, W), y: clampTo((a + b) / 2, viewport.h, -TOP, H) };
  }

  /** A corner of the camera's window, kept inside the arena (centred when it all fits). */
  const inArena = (want, size, lo, hi) => (hi - lo <= size ? lo + (hi - lo - size) / 2 : Math.max(lo, Math.min(hi - size, want)));
  /** The window as drawn this frame, in whole pixels, in step with the player's creature (steadywindow.js: neither it nor its light trembles). */
  const edgeX = {}, edgeY = {};
  function windowNow() {
    const c = v.me, x = steadyEdge(edgeX, c.x, cam.x, !!cam.mine), y = steadyEdge(edgeY, c.y, cam.y, !!cam.mine);
    return { x: Math.round(inArena(x, viewport.w, 0, W)), y: Math.round(inArena(y, viewport.h, floorTop() - TOP, floorFoot())) };
  }
  /** Is this fight on the leviathan's island? */
  function onIsle() { const p = v.adv && v.adv.place; return !!(p && p.room && p.room.id === "isle"); }
  /** The island, or the ice staircase as it rises (only then: the walk up has the view of the fight again). */
  function tallScene() { const s = v.adv && v.adv.place && v.adv.place.stair; const p = v.adv && v.adv.place; return onIsle() || !!(s && s.st === "rises") || !!(p && p.hall && p.down && p.state === "enter"); }
  /** On the leviathan's island (prototype adv_leviathan_island) the view leans to where it is under the water, so that both are seen. */
  function isleEye() {
    const f = ((v.adv && v.adv.foes) || []).find((q) => q.show && q.show.tide && q.boss && !q.leaving && (q.show.isle || q.show.leap)); if (!f || !(v.adv.place && v.adv.place.room && v.adv.place.room.id === "isle")) return null;
    const m = MD ? MD.eye(v.me) : v.me, L = f.show.leap, to = L && L.hx != null ? { x: L.hx, y: L.hy } : calm() ? v.adv.place.room : f, lean = (d, most) => Math.max(-most, Math.min(most, d * (f.show.isle && f.show.isle.part === "under" ? 0.3 : 0.5)));
    return { x: m.x + lean(to.x - m.x, viewport.w / 2 - 44), y: m.y + lean(to.y - m.y, viewport.h / 2 - 80) };
  }
  /** Where it will come up, when that is outside the picture: a small lantern at the edge, pointing there. */
  function isleMark(now) {
    const f = ((v.adv && v.adv.foes) || []).find((q) => q.show && q.show.isle && q.show.isle.part === "tell"); if (!f) return;
    const at = f.show.isle, x0 = drawn.x + 14, y0 = drawn.y + 14, x1 = drawn.x + viewport.w - 14, y1 = drawn.y + viewport.h - 14, x = Math.round(Math.max(x0, Math.min(x1, at.x))), y = Math.round(Math.max(y0, Math.min(y1, at.y)));
    if (Math.hypot(at.x - x, at.y - y) < 20) return;
    const r = calm() || Math.floor(now / 250) % 2 ? 5 : 4, dx = Math.sign(Math.round((at.x - x) / 20)), dy = dx ? 0 : Math.sign(at.y - y);
    for (const [q, col] of [[r + 1, "#2e222f"], [r, "#f79617"], [r - 2, "#f9c22b"]]) { ctx.fillStyle = col; for (let i = -q; i <= q; i++) { const w = Math.floor(Math.sqrt(q * q - i * i)); ctx.fillRect(x - w, y + i, w * 2 + 1, 1); } }
    ctx.fillStyle = "#f9c22b"; for (let i = 0; i < 4; i++) { const n = 3 - i; if (dx) ctx.fillRect(x + dx * (r + 3 + i), y - n, 1, n * 2 + 1); else ctx.fillRect(x - n, y + dy * (r + 3 + i), n * 2 + 1, 1); }
  }
  /** The windows as they will stand when the player comes to the boss's own room (first where the run down to it goes on), until
   * they are there: their ground is laid ahead (softground.js step). */
  function thenAt() {
    const p = v.adv && v.adv.place, l = p && !p.down && !p.crossed && p.landed, f = l && map.floors && map.floors.find((q) => l.y >= q.y0 * TILE && l.y < (q.y0 + q.rows) * TILE);
    if (!f || f === floorNow) return null;
    const soon = p.state === "enter" || p.state === "open", at = (q) => ({ x: inArena(q.x - viewport.w / 2, viewport.w, 0, W), y: inArena(q.y - 24 - viewport.h / 2, viewport.h, f.y0 * TILE - TOP, (f.y0 + f.rows) * TILE), w: viewport.w, h: viewport.h, soon });
    return (p.run && p.run.to ? [p.run.to, l] : [l]).map(at);
  }
  /** Follow the player's creature: a small lead where it is going, kept inside the arena (centred when it all fits). */
  function moveCamera(dt) {
    if (ADV && tallScene() !== isleSeen) { isleSeen = !isleSeen; fit(); }
    const me = (v.adv && v.adv.ending && v.adv.ending.eye) || (v.adv && v.adv.home && v.adv.home.eye) || (v.adv && v.adv.fork && v.adv.fork.eye) || (v.adv && v.adv.place && v.adv.place.eye) || (v.adv && v.adv.formEye) || isleEye() || (MD ? MD.eye(v.me) : v.me); // (on an attack along a path: the view keeps to the middle of it, motiondraw.js)
    cam.mine = Math.abs(me.x - v.me.x) < 1 && Math.abs(me.y - v.me.y) < 1; // (the window follows the creature itself, not a boss or a picture)
    if (map.floors) { // (Adventure's floors: the creature on another floor now: the window is put there at once, and the minimap shows that floor)
      const f = map.floors.find((x) => v.me.y >= x.y0 * TILE && v.me.y < (x.y0 + x.rows) * TILE) || floorNow;
      if (f !== floorNow) { floorNow = f; cam.ready = false; cam.at = null; cam.vx = 0; cam.vy = 0; miniBase = null; mini.height = f.rows * MINI; }
    }
    if (cam.at && dt > 0) {
      const jump = Math.hypot(me.x - cam.at.x, me.y - cam.at.y) > 40; // stepped in somewhere else: no lead from that
      const vx = jump ? 0 : (me.x - cam.at.x) / dt, vy = jump ? 0 : (me.y - cam.at.y) / dt;
      // smoothed slowly (about 0.4 s), so running into a wall, edging round a corner or being knocked back by a hit
      // eases the lead away instead of swinging the view
      const k = Math.min(1, dt * 2.5);
      cam.vx += (vx - cam.vx) * k;
      cam.vy += (vy - cam.vy) * k;
    }
    cam.at = { x: me.x, y: me.y };
    const lead = { x: Math.max(-36, Math.min(36, cam.vx * LEAD)), y: Math.max(-24, Math.min(24, cam.vy * LEAD)) };
    const fog = RAID && v.meaning ? fogFrame(v.meaning, inArena) : null;
    const tx = fog ? fog.x : inArena(me.x + lead.x - viewport.w / 2, viewport.w, 0, W);
    let up = me.y - 24 + lead.y - viewport.h / 2;
    for (const b of (v.adv && v.adv.foes) || []) if (b.tall && !b.leaving && Math.abs(b.x - me.x) < 130 && me.y - b.y > -20 && me.y - b.y < 130) up = Math.min(up, Math.max(b.y - b.tall - 6, me.y + 34 - viewport.h)); // (a boss taller than the view, prototype adv_bosses_new: its face stays on the screen, and so does the creature)
    let tx1 = tx, ty = fog ? fog.y : inArena(up, viewport.h, floorTop() - TOP, floorFoot());
    for (const b of (v.adv && v.adv.foes) || []) if (b.show && b.show.page) { const to = leanTo(b, me, { x: tx, y: ty }, viewport); if (to.x !== tx || to.y !== ty) { tx1 = inArena(to.x, viewport.w, 0, W); ty = inArena(to.y, viewport.h, floorTop() - TOP, floorFoot()); } } // (Blank Page lying down, prototype adv_boss_ideas: all of him stays in the picture)
    if (!cam.ready) { cam.x = tx1; cam.y = ty; cam.ready = true; return; }
    const f = 1 - Math.exp(-dt * FOLLOW);
    cam.x += (tx1 - cam.x) * f;
    cam.y += (ty - cam.y) * f;
  }

  /** A hint card lying on the arena: its picture bobbing over a small shadow, with a glint now and then. */
  function drawPickup(p, now) {
    const x = Math.round(p.x), y = Math.round(p.y);
    const bob = Math.round(Math.sin(now / 260 + p.id) * 2);
    ctx.fillStyle = "rgba(0, 0, 0, .28)";
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = want("icon/hint.png");
    if (img) ctx.drawImage(img, x - 8, y - 22 + bob, 16, 16);
    else { ctx.fillStyle = "#ffd54a"; ctx.fillRect(x - 5, y - 20 + bob, 10, 12); }
    if ((now + p.id * 700) % 1600 < 260) { // the glint
      ctx.fillStyle = "#fff";
      ctx.fillRect(x + 4, y - 22 + bob, 5, 1);
      ctx.fillRect(x + 6, y - 24 + bob, 1, 5);
    }
  }

  // A big tree (a prop marked `fade`: High pass's frosted trees, twice a creature's height and more; advareas.js) thins
  // while something a player must see is behind its crown: their own creature (from a little way off, so what a tree
  // hides shows as they come near), a foe, or an attack's warning on the ground. Only what is behind it counts: in
  // front of its foot, everything is drawn over the tree anyway.
  const CROWN_THIN = 0.36, crownOf = new WeakMap();
  function crownAlpha(p, cx, bottom, fw, h) {
    const x0 = cx - fw / 2, top = bottom - h;
    const within = (q, pad, up) => !!q && q.x > x0 - pad && q.x < x0 + fw + pad && q.y < bottom + 2 && q.y - up > top - pad;
    let thin = within(v.me, 22, 0);
    if (!thin && v.adv) for (const f of v.adv.foes || []) if (!f.leaving && within(f, 6, 0)) { thin = true; break; }
    if (!thin) for (const z of v.zones || []) if (within(z, 4, 0)) { thin = true; break; } // (a foe's danger zone, by its middle)
    const want = thin ? CROWN_THIN : 1, was = crownOf.has(p) ? crownOf.get(p) : 1;
    const k = calm() || Math.abs(want - was) < 0.02 ? want : was + (want - was) * 0.18;
    crownOf.set(p, k);
    return k;
  }
  function drawProp(p, now) {
    if (NEWPROPS && NEWPROPS.draw(ctx, p, TILE, p.fade ? (cx, bottom, w, h) => crownAlpha(p, cx, bottom, w, h) : null, now)) return;
    const info = PROPS[p.id];
    const hung = map.rooms ? lampPiece(map, p) : undefined; if (hung === null) return; // (inside the Marid's lamp)
    const piece = hung || pieceOf(p.id, false, { x: p.x, y: p.y, flip: p.flip, alt: p.alt, theme: map.theme }), pic = piece && want(piece.file); // (prototype new_ground: the approved new pieces, newprops.js)
    if (piece && !hung && !pic) return; // (on its way)
    if (pic) { if (piece.moves) piece.look = lookNow(piece, p, now, calm()); drawPiece(ctx, pic, piece, p.x * TILE + (p.w * TILE) / 2, (p.y + 1) * TILE, { flip: p.flip, alpha: p.fade ? crownAlpha(p, p.x * TILE + (p.w * TILE) / 2, (p.y + 1) * TILE, pic.width / (piece.looks || 1), pic.height) : 1 }); return; }
    const img = info && want(p.alt && info.alt ? info.alt : info.art);
    const footW = p.w * TILE;
    const cx = p.x * TILE + footW / 2;
    const bottom = (p.y + 1) * TILE;
    if (img) {
      const own = (info.frames || 1) * (info.variants || 1), fw = img.width / (own * (info.looks || 1)); // (`looks`: a second look after the first, shown when the prop is `alt`) (a strip of looks and frames: the hedges, the brazier's fire; still with "reduce motion")
      ctx.save();
      if (p.fade) ctx.globalAlpha = crownAlpha(p, cx, bottom, fw, img.height);
      ctx.translate(Math.round(cx), bottom);
      if (p.flip) ctx.scale(-1, 1);
      const lit = litCell(p, now, calm()), fire = lit && want(lit.art); // (the small kiln's fire)
      if (fire) ctx.drawImage(fire, lit.k * fw, 0, fw, fire.height, -Math.round(fw / 2), -fire.height, fw, fire.height);
      else ctx.drawImage(img, (propCell(p, now, calm()) + (p.alt && info.looks > 1 ? own : 0)) * fw, 0, fw, img.height, -Math.round(fw / 2), -img.height, fw, img.height);
      ctx.restore();
      return;
    }
    const [w, hgt] = (info && info.size) || [16, 16];
    ctx.fillStyle = "#3b3347";
    ctx.fillRect(Math.round(cx - w / 2) + 1, bottom - hgt + 2, w - 2, hgt - 2);
    ctx.fillStyle = "rgba(255, 255, 255, .15)";
    ctx.fillRect(Math.round(cx - w / 2) + 2, bottom - hgt + 3, w - 4, 2);
  }

  /** A warning on the ground: a circle (an area: what is inside it is hit) or a strip (a beam or a shot's line). */
  /** The player's aim (prototype "battle_aim"): a small cross in a ring at the point, brighter in the aim moment. */
  function drawCrosshair(p, now, strong) {
    const r = 6 + (strong ? Math.sin(now / 90) : 0);
    const x = Math.round(p.x) + 0.5, y = Math.round(p.y) + 0.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.moveTo(x + dx * (r - 3), y + dy * (r - 3));
      ctx.lineTo(x + dx * (r + 3), y + dy * (r + 3));
    }
    ctx.lineWidth = 3; // a dark edge first, so it shows on snow and sand as well as on dark ground
    ctx.strokeStyle = "rgba(20, 12, 40, .7)";
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = strong ? "rgba(255, 213, 74, 1)" : "rgba(255, 255, 255, .9)";
    ctx.stroke();
    ctx.restore();
  }

  /** `edge`: also a dark outline (the player's aim, so it reads on light ground). `element`: an area or a cone is shown
   * by that element's marks round its edge, a thin line and only a faint wash (prototype "move_variety"; without it,
   * the plain filled shape as before). */
  function warnShape(side, shape, alpha, edge = false, element = null) {
    ctx.fillStyle = side === "me" ? `rgba(255, 213, 74, ${alpha})` : `rgba(255, 64, 64, ${alpha})`;
    if (edge) { ctx.strokeStyle = "rgba(20, 12, 40, .55)"; ctx.lineWidth = 1; }
    const marks = VARIETY && element ? fx("mark", element) : null;
    const cone = shape.half > 0 && shape.len > 0, reachR = cone || !shape.r ? shape.len || 0 : shape.r, hot = !!hotAt && hotIn({ x0: shape.x - reachR, y0: shape.y - reachR, x1: shape.x + reachR, y1: shape.y + reachR }); // (on lava: a dark line round it)
    if ((shape.r && !shape.len) || cone) {
      const ang = cone ? Math.atan2(shape.dy ?? (shape.dir && shape.dir.y), shape.dx ?? (shape.dir && shape.dir.x)) : 0;
      const r = cone ? shape.len : shape.r;
      ctx.beginPath();
      if (cone) { ctx.moveTo(shape.x, shape.y); ctx.arc(shape.x, shape.y, r, ang - shape.half, ang + shape.half); ctx.closePath(); }
      else ctx.arc(shape.x, shape.y, r, 0, Math.PI * 2);
      if (hotAt) darkLine(hot ? 4 : 3, 0.8);
      if (!marks && !cone) { ctx.fill(); if (edge) ctx.stroke(); return; }
      ctx.save();
      ctx.fillStyle = side === "me" ? `rgba(255, 213, 74, ${alpha * 0.4})` : `rgba(255, 64, 64, ${alpha * 0.4})`;
      ctx.fill();
      ctx.lineWidth = 1; // the thin warning edge
      ctx.strokeStyle = side === "me" ? `rgba(255, 213, 74, ${Math.min(1, alpha * 2.4)})` : `rgba(255, 70, 70, ${Math.min(1, alpha * 2.4)})`;
      ctx.stroke();
      ctx.restore();
      if (marks) { // the element's marks round the edge (along the arc for a cone)
        const span = cone ? shape.half * 2 : Math.PI * 2;
        const n = Math.max(cone ? 3 : 6, Math.round((span * r) / 18));
        const k = loopFrame("mark", marks, performance.now());
        for (let j = 0; j < n; j++) {
          const a = cone ? ang - shape.half + (span * (j + 0.5)) / n : (j / n) * Math.PI * 2;
          drawFx(marks, "mark", (k + j) % marks.frames, shape.x + Math.cos(a) * r, shape.y + Math.sin(a) * r);
        }
      }
      return;
    }
    const dx = shape.dx ?? (shape.dir && shape.dir.x), dy = shape.dy ?? (shape.dir && shape.dir.y);
    if (!Number.isFinite(dx) || !shape.len) return;
    const w = shape.width || 8;
    ctx.save();
    ctx.translate(shape.x, shape.y);
    ctx.rotate(Math.atan2(dy, dx));
    if (hotAt) { ctx.beginPath(); ctx.rect(0, -w / 2, shape.len, w); darkLine(hot ? 4 : 3, 0.8); }
    ctx.fillRect(0, -w / 2, shape.len, w);
    if (edge) ctx.strokeRect(0.5, -w / 2 + 0.5, shape.len - 1, w - 1);
    ctx.restore();
  }

  // ----- a raid: the boss, the other players' creatures, the danger zones -----
  /** The boss's picture now: its own animations when drawn (game-art/boss/<id>/<anim>.png, frames side by side), else
   * the older single pictures (<id>_idle.png, two frames; _hurt; _down). A raid's comes in its version only (the owner,
   * 2026-12-19: "I never want to see like a normal boss"): null until that is in, and a plain dark shape stands there. */
  function bossFrame(bv, now, pose = null) { // (pose: raid_fx, how it holds itself round its attack's landing)
    const id = bv.id;
    const anim = bv.fainted || (bv.act && bv.act.kind === "faint") ? "faint" : pose ? "attack" : bv.hurt ? "hit" : bv.act && bv.act.kind === "attack" ? "attack" : "idle";
    const dir = RAID && !ADV ? `boss/${id}/${v.raid && v.raid.look}` : `boss/${id}`;
    const own = RAID && !ADV && !raidSheets(id, v.raid && v.raid.look).length ? null : want(`${dir}/${anim}.png`) || (RAID && !ADV && want(`${dir}/idle.png`));
    if (own) {
      const n = Math.max(1, Math.round(own.width / own.height));
      const i = pose && (anim === "attack" || anim === "idle") ? Math.min(n - 1, pose.frame) : anim === "idle" ? Math.floor(now / 180) % n : Math.min(n - 1, Math.floor((bv.act ? bv.act.t : anim === "faint" ? 1 : 0.5) * n)); // (down: its last faint frame)
      return { img: own, sx: i * own.height, size: own.height };
    }
    if (RAID && !ADV) return null;
    const old = anim === "faint" ? want(`boss/${id}_down.png`) : anim === "hit" ? want(`boss/${id}_hurt.png`) : want(`boss/${id}_idle.png`);
    if (!old) return null;
    const n = Math.max(1, Math.round(old.width / old.height));
    return { img: old, sx: (Math.floor(now / 400) % n) * old.height, size: old.height };
  }
  function drawBoss(now) {
    const bv = v.foe;
    const pose = RFX && !bv.fainted && !bv.stunned ? RFX.pose(bv) : null;
    const fr = RSTRIP ? { size: RSTRIP.tall + 6 } : bossFrame(bv, now, pose);
    const x = Math.round(bv.x), y = Math.round(bv.y);
    // its shadow, and a red glow under it in a rage
    ctx.fillStyle = RSTRIP && !RSTRIP.shadow && !bv.rage ? "transparent" : bv.rage ? `rgba(229, 72, 77, ${0.25 + 0.1 * Math.sin(now / 120)})` : "rgba(20, 10, 38, .43)";
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 1, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const mood = RAID && v.raid && v.raid.mood && MOODS[v.raid.mood];
    if (mood && !bv.fainted) { // its mood's colour round its feet (raid_variants), so the mood shows on the boss too
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(now / 200);
      ctx.strokeStyle = mood.colour;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 1, 36, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (FORG && FORG.body(v)) return;
    const strip = RSTRIP && RSTRIP.body(v, now);
    if (!fr || (RSTRIP && !strip)) {
      if (RAID && !ADV) { // its version isn't in yet (a slow network): a shape in the dark, never another boss
        ctx.fillStyle = "rgba(20, 10, 38, .7)";
        ctx.beginPath();
        ctx.ellipse(x, y - 28, 24, 30, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const lunge = bv.act && bv.act.kind === "attack" && !(RAID && !ADV) && !want(`boss/${bv.id}/attack.png`) ? Math.sin(Math.min(1, bv.act.t) * Math.PI) * 6 : 0; // (until its attack is drawn)
    const bob = bv.fainted ? 0 : Math.round(Math.sin(now / 420) * 1.5);
    if (!strip) {
    if (RBODY && !rbody) rbody = { body: bodyOf(bv.id, { seed: map.seed || 0, calm }) };
    if (rbody && rbody.body && RBODY.ready(bv.id, v.raid.look)) {
      RBODY.draw(bv.id, v.raid.look, solveRig(rbody.body.update(v)), { x, flip: bv.face > 0, time: clockOf(v), alpha: bv.fainted && !(bv.act && bv.act.kind === "faint") ? 0.7 : 1 });
    } else {
    ctx.save();
    ctx.translate(x, y - lunge + bob);
    if (pose) { ctx.translate(pose.dx, pose.dy); ctx.scale(pose.sx, pose.sy); }
    if (bv.face > 0) ctx.scale(-1, 1); // (the pictures face left)
    if (bv.fainted && !(bv.act && bv.act.kind === "faint")) ctx.globalAlpha = 0.6;
    ctx.drawImage(fr.img, fr.sx, 0, fr.size, fr.size, -Math.round(fr.size / 2), -fr.size + 6, fr.size, fr.size);
    ctx.restore();
    }
    }
    if (bv.shield) { // the fog wrapped round it: it can't be hurt until the stones are lit (or its own trick's colour: raid_variants)
      const r = Math.round(fr.size / 2) + 4, cy = y - Math.round(fr.size / 2) + 6;
      const [rgb, edge] = SHIELD_RGB[(v.raid && v.raid.trick) || "stones"] || SHIELD_RGB.stones;
      ctx.save();
      ctx.fillStyle = `rgba(${rgb}, ${0.28 + 0.06 * Math.sin(now / 260)})`;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (bv.stunned) { // stunned: little stars going round over it
      const top = y - fr.size + 2;
      for (let k = 0; k < 3; k++) {
        const a = now / 300 + (k * Math.PI * 2) / 3;
        ctx.fillStyle = k === 0 ? "#fff6c8" : "#f6d860";
        ctx.fillRect(Math.round(x + Math.cos(a) * 16) - 1, Math.round(top + Math.sin(a) * 4) - 1, 3, 3);
      }
    }
  }
  /** Where to stand to light a word stone: a gold ring on the ground round each dark one, the size of the spot that
   * asks the word (STONE_R + 8, crowdbattle.js shieldTick), brighter and filled while my creature stands in it (the
   * owner, 2026-12-13: "Fog shields show nothing when you stand by them"; the stone alone hid under the creature). */
  function drawStoneRings(now) {
    const me = v.me, r = STONE_R + 8;
    for (const st of v.stones || []) {
      if (st.lit) continue;
      const inside = !!(me && !me.fainted && Math.hypot(me.x - st.x, me.y - st.y) <= r);
      const pulse = 0.5 + 0.5 * Math.sin(now / 180);
      ctx.save();
      ctx.fillStyle = `rgba(249, 194, 43, ${inside ? 0.3 + 0.1 * pulse : 0.1 + 0.06 * pulse})`;
      ctx.strokeStyle = `rgba(249, 194, 43, ${inside ? 0.95 : 0.55 + 0.3 * pulse})`;
      ctx.lineWidth = inside ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(st.x), Math.round(st.y), r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  /** This raid's colour version's warning colours for its boss's moves and its mood's chasers (raid_variants), or null. */
  function raidLook(move) {
    const r = RAID && v.raid;
    if (!r || !r.boss) return null;
    const own = moveBoss(move) === r.boss, chaser = move === "swarm_chaser";
    if (!own && !chaser) return null;
    return lookColours(r.boss, r.look) || (chaser ? BOSS_LOOK[r.boss] || null : null);
  }
  /** The lights go out (Bottled Storm, raid.js `dark`; prototype raid_fair: its words said so and nothing darkened): the
   * arena dims softly, all but close round the boss, where its ring never reaches. Its warnings are drawn after it. True while it dims. */
  let dim = 0;
  function dimOut(dt) {
    dim = Math.max(0, Math.min(1, dim + (v.raid && v.raid.dark && !v.over ? dt / 0.5 : -dt / 0.7)));
    const q = v.boss; if (dim <= 0 || !q) return false;
    const g = ctx.createRadialGradient(q.x, q.y - 8, 34, q.x, q.y - 8, 96);
    g.addColorStop(0, "rgba(10, 6, 24, 0)"); g.addColorStop(1, `rgba(10, 6, 24, ${(0.56 * dim).toFixed(3)})`);
    ctx.fillStyle = g; ctx.fillRect(drawn.x, drawn.y, viewport.w, viewport.h);
    return true;
  }
  /** A Shrouded boss's dark (raid_variants): everything past a circle round my creature fades to near black. */
  function shroud() {
    const me = v.me, r = MOODS.shrouded.sight;
    if (!me) return;
    const x = Math.round(me.x), y = Math.round(me.y) - 10, g = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
    g.addColorStop(0, "rgba(10, 6, 18, 0)");
    g.addColorStop(1, "rgba(10, 6, 18, .84)");
    ctx.fillStyle = g;
    ctx.fillRect(drawn.x, drawn.y, viewport.w, viewport.h);
  }
  /** A word stone: dark until a right answer lights it (game-art/boss/stone.png: unlit, lit). With raid_variants, the
   * other bosses' own spots: a lantern, the bottle, a shadow of the boss, or one of its halves. */
  function drawStone(st, now) {
    if (st.kind === "copies" || st.kind === "halves") return drawShadow(st, now);
    if (st.kind === "lanterns") return drawLantern(st, now);
    if (st.kind === "bottle") return drawBottle(st, now);
    const img = want("boss/stone.png");
    const x = Math.round(st.x), y = Math.round(st.y);
    ctx.fillStyle = "rgba(20, 10, 38, .43)";
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 1, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (img) {
      const w = img.width / 2;
      ctx.drawImage(img, st.lit ? w : 0, 0, w, img.height, x - Math.round(w / 2), y - img.height + 2, w, img.height);
    } else {
      ctx.fillStyle = st.lit ? "#f6d860" : "#7d7268";
      ctx.fillRect(x - 6, y - 20, 12, 20);
    }
    if (st.lit) { // its glow
      ctx.fillStyle = `rgba(246, 216, 96, ${0.18 + 0.08 * Math.sin(now / 200)})`;
      ctx.beginPath();
      ctx.arc(x, y - 10, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  /** A shadow of the Si'lat (one is its real voice) or a half of the Nasnas: its own picture, faint; a half lit by a
   * right answer shows bright with its time running out round it; a shadow found false is gone (raid_variants). */
  function drawShadow(st, now) {
    if (st.kind === "copies" && st.lit) return;
    const fr = bossFrame({ id: v.foe.id, act: null, hurt: false, fainted: false }, now);
    const x = Math.round(st.x), y = Math.round(st.y);
    ctx.fillStyle = "rgba(20, 10, 38, .3)";
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 1, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (fr) {
      const half = st.kind === "halves" ? (v.stones.indexOf(st) % 2) : -1;
      ctx.save();
      ctx.globalAlpha = st.lit ? 0.95 : 0.45 + 0.1 * Math.sin(now / 300 + x);
      ctx.beginPath();
      if (half >= 0) ctx.rect(x - (half ? 0 : fr.size / 2), y - fr.size, fr.size / 2, fr.size + 8); else ctx.rect(x - fr.size, y - fr.size, fr.size * 2, fr.size + 8);
      ctx.clip();
      ctx.drawImage(fr.img, fr.sx, 0, fr.size, fr.size, x - Math.round(fr.size / 2), y - fr.size + 6, fr.size, fr.size);
      ctx.restore();
    }
    if (st.lit && st.left) timeRing(x, y - 34, st.left / 30);
  }
  /** The Ifrit's lantern (drawn here until the asset chat's picture): dark, or alight with its time running out. */
  function drawLantern(st, now) {
    const x = Math.round(st.x), y = Math.round(st.y);
    ctx.fillStyle = "rgba(20, 10, 38, .43)";
    ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    const img = want("boss/lantern.png"); // (the asset chat's: unlit, lit)
    if (img) { const w = img.width / 2; ctx.drawImage(img, st.lit ? w : 0, 0, w, img.height, x - Math.round(w / 2), y - img.height + 2, w, img.height); }
    else {
      ctx.fillStyle = "#3e3546"; ctx.fillRect(x - 1, y - 22, 2, 22); // its post
      ctx.fillStyle = "#625565"; ctx.fillRect(x - 5, y - 30, 10, 10); // its cage
      ctx.fillStyle = st.lit ? "#f9c22b" : "#2e222f"; ctx.fillRect(x - 3, y - 28, 6, 6); // its flame, or none
    }
    if (st.lit) {
      ctx.fillStyle = `rgba(249, 194, 43, ${0.2 + 0.08 * Math.sin(now / 150)})`;
      ctx.beginPath(); ctx.arc(x, y - 25, 16, 0, Math.PI * 2); ctx.fill();
      if (st.left) timeRing(x, y - 40, st.left / 30);
    }
  }
  /** The Marid's bottle (drawn here until the asset chat's picture): how many right answers it has had of those needed,
   * and the time left once the first is in. */
  function drawBottle(st, now) {
    const x = Math.round(st.x), y = Math.round(st.y), bt = (v.raid && v.raid.bottle) || { n: 0, need: 1, left: 0 };
    ctx.fillStyle = "rgba(20, 10, 38, .43)";
    ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
    const k = Math.min(1, bt.n / Math.max(1, bt.need));
    const img = want("boss/bottle.png"); // (the asset chat's: open, cork half in, sealed)
    if (img) { const w = img.width / 3, f = k >= 1 ? 2 : bt.n ? 1 : 0; ctx.drawImage(img, f * w, 0, w, img.height, x - Math.round(w / 2), y - img.height + 2, w, img.height); }
    else {
      ctx.fillStyle = "#0b5e65"; ctx.fillRect(x - 8, y - 18, 16, 18); ctx.fillRect(x - 3, y - 26, 6, 8); // body, neck
      ctx.fillStyle = "#30e1b9"; ctx.fillRect(x - 6, y - 2 - Math.round(14 * k), 12, Math.round(14 * k)); // filled as it seals
      ctx.fillStyle = "#8a6a45"; ctx.fillRect(x - 3, y - 29 + Math.round(3 * k), 6, 4); // the cork, sinking in
    }
    const need = Math.min(12, bt.need || 1); // a dot for each right answer it needs, filled as they come
    for (let i = 0; i < need; i++) { ctx.fillStyle = i < bt.n ? "#30e1b9" : "rgba(20, 10, 38, .6)"; ctx.fillRect(x - need * 2 + i * 4, y - 36, 3, 3); }
    if (bt.n) timeRing(x, y - 46, bt.left / 40);
    void now;
  }
  /** A small ring that empties as a lit spot's time runs out (`k`: the share left). */
  function timeRing(x, y, k) {
    ctx.save();
    ctx.strokeStyle = "rgba(20, 10, 38, .6)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#f9c22b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, k))); ctx.stroke();
    ctx.restore();
  }
  /** The gold arrow circling my creature, pointing at the nearest stone not yet lit (game-art/boss/arrow.png: two
   * frames, pointing right and down-right; the other directions are those turned a quarter at a time, so no pixel blurs). */
  function drawArrow(now) {
    const open = (v.stones || []).filter((st) => !st.lit);
    const me = v.me;
    if (!open.length || !me || me.fainted) return;
    const to = open.reduce((a, c) => (Math.hypot(c.x - me.x, c.y - me.y) < Math.hypot(a.x - me.x, a.y - me.y) ? c : a));
    if (Math.hypot(to.x - me.x, to.y - me.y) < 26) return; // (already there)
    const ang = Math.atan2(to.y - me.y, to.x - me.x);
    const oct = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8; // 0 right, 1 down-right, 2 down, ...
    const r = 24 + Math.sin(now / 160);
    const cx = Math.round(me.x + Math.cos((oct * Math.PI) / 4) * r), cy = Math.round(me.y - 10 + Math.sin((oct * Math.PI) / 4) * r);
    const img = want("boss/arrow.png");
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.floor(oct / 2) * (Math.PI / 2));
    if (img) { const w = img.width / 2; ctx.drawImage(img, oct % 2 ? w : 0, 0, w, img.height, -Math.floor(w / 2), -Math.floor(img.height / 2), w, img.height); }
    else { ctx.fillStyle = "#f6d860"; ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-4, -4); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // "Find the meaning": the fog over the arena, clear round my four patches; their meanings as text over them (crisp,
  // in their own language and direction), my word in a box at the top with the seconds left.
  let fogSeen = null; // {id, uid}: the last patches shown (the answer is marked when the fog lands)
  const fogLabels = [];
  function drawFog(now) {
    const m = v.meaning;
    if (!m) return;
    fogSeen = { id: m.id, uid: m.uid };
    const k = 1 - m.timeLeft / Math.max(0.1, m.total);
    ctx.save();
    ctx.fillStyle = `rgba(74, 52, 112, ${0.12 + 0.3 * k})`;
    ctx.beginPath();
    ctx.rect(drawn.x - 32, drawn.y - 32, viewport.w + 64, viewport.h + 64);
    for (const sp of m.spots) ctx.ellipse(sp.x, sp.y, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill("evenodd");
    for (const sp of m.spots) {
      ctx.fillStyle = `rgba(244, 242, 238, ${0.35 + 0.1 * Math.sin(now / 180)})`;
      ctx.strokeStyle = "rgba(255, 246, 200, .9)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  function paintFog() {
    const m = v.meaning;
    let box = $(".lb-fog");
    const ground = $(".lb-ground");
    if (!m) {
      if (box) box.hidden = true;
      ground.style.visibility = "";
      for (const l of fogLabels.splice(0)) l.remove();
      if (bannerHeld) { const [text, ms] = bannerHeld; bannerHeld = null; banner(text, ms); }
      return;
    }
    if (!box) {
      box = h(`<div class="lb-fog" aria-live="polite"><span class="lb-fog-ask"></span><strong class="lb-fog-word" dir="auto"></strong><span class="lb-fog-left" translate="no"></span></div>`);
      $(".lb-arena").append(box);
    }
    box.hidden = false;
    box.classList.toggle("low", fogPlace.id === m.id && fogPlace.at === "low");
    const under = fogPlace.id === m.id && fogPlace.at === "under";
    box.classList.toggle("under", under);
    ground.style.visibility = under ? "hidden" : ""; // (the box is over the ground's line: none of it peeking out under the box)
    box.querySelector(".lb-fog-ask").textContent = m.reverse ? t("Stand on your word for:") : t("Stand on the meaning of:");
    const word = box.querySelector(".lb-fog-word");
    if (word.textContent !== m.prompt) { word.textContent = m.prompt; setLang(word, detectLanguage(m.prompt)); }
    box.querySelector(".lb-fog-left").textContent = `${Math.ceil(m.timeLeft)}`;
    while (fogLabels.length < 4) { const l = h(`<span class="lb-patch" dir="auto"></span>`); $(".lb-floats").append(l); fogLabels.push(l); }
    m.spots.forEach((sp, i) => {
      const l = fogLabels[i];
      const text = m.labels ? m.labels[i] || "" : "";
      if (l.textContent !== text) { l.textContent = text; if (text) setLang(l, detectLanguage(text)); }
      // (kept inside the arena: a long word on a patch by the map's side ran past the arena's edge)
      const wide = l.parentElement.clientWidth, half = l.offsetWidth / 2 + 2, at = ((sp.x - drawn.x) / viewport.w) * wide;
      l.style.left = `${half * 2 >= wide ? wide / 2 : Math.max(half, Math.min(wide - half, at))}px`;
      l.style.top = `${((sp.y - 14 - drawn.y) / viewport.h) * 100}%`;
    });
  }
  /** Another player's creature, with their name over it (from their own device: drawn as text, never as markup). */
  /** The focus shield in a raid (prototype pve_focus): a teal bubble round each creature whose card's shield is up (mine,
   * and the others'), fading in its last moments. Adventure draws its own (adventure-draw.js, its shield's pictures). */
  function focusBubbles(v, now) {
    if (DOMES) return; // (prototype magic_shield)
    const who = [v.me && { f: v.me, left: v.focus }, ...(v.allies || []).map((a) => ({ f: a, left: a.focus }))];
    for (const w of who) {
      if (!w || !(w.left > 0) || w.f.fainted || w.f.out) continue;
      const x = Math.round(w.f.x), y = Math.round(w.f.y) - 14, r = 22 + (calm() ? 0 : Math.sin(now / 300));
      ctx.save();
      ctx.globalAlpha = Math.min(1, w.left / 0.6);
      ctx.fillStyle = "rgba(48, 225, 185, 0.16)";
      ctx.strokeStyle = "rgba(143, 248, 226, 0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  // A dark creature on dark ground gets a rim (darkrim.js; only with its new look): how bright the ground is behind each,
  // under the arena's light or the hour's.
  const rims = new Map(), tileId = (tx, ty) => arena.tileAt(map, tx, ty);
  function rimAt(who, x, y, now) {
    if (!feature("creatures_new_art") || (CLEAR && CLEAR.on)) return false; // (clearview.js puts the line on, by the ground as it is drawn)
    if (!rims.has(who)) rims.set(who, rimWatch());
    const lum = groundLum(tileId, x, y);
    if (!litNow) return rims.get(who)(lum * (SHADE[LOOK ? LOOK.light : map.light] || 1), now);
    const sky = (LOOK && NET.sky && NET.sky()) || battleSky(map, { shared: !!NET, hour: hourOf() });
    return rims.get(who)(nightLum(lum, sky.indoor ? 1 : nightShare(sky.hour)), now);
  }
  function drawAlly(a, now) {
    if (a.fainted && (!a.act || a.act.t > 0.5)) return;
    const f = { look: a.look }, hurt = !!a.act && a.act.kind === "hurt";
    const hit = feature("creatures_new_art") ? hits(`ally:${a.id}`, hurt, hurt ? a.act.t : 0, now, calm()) : null;
    const turn = strides(`ally:${a.id}`, a.look, a.act ? null : !!a.moving, now, (p) => creatureFrame(`ally:${a.id}`, f, 0, p));
    const pose = turn || (a.act ? { anim: "idle", frame: 0, act: a.act.kind, t: Math.min(7, Math.floor(a.act.t * 8)) / 8, eyes: "open", hit }
      : a.moving ? animAt(a.look, "walk", now) : animAt(a.look, "idle", now, 2));
    const img = creatureFrame(`ally:${a.id}`, f, 0, pose);
    const shadow = art.get("fx/shadow_m.png");
    ctx.save();
    ctx.translate(Math.round(a.x), Math.round(a.y));
    const k = BODY();
    if (k !== 1) ctx.scale(k, k);
    if (shadow) ctx.drawImage(shadow, -Math.round(shadow.width / 2), -Math.floor(shadow.height / 2));
    if (a.face < 0) ctx.scale(-1, 1);
    if (img) drawLiving(ctx, img, a.look, now, rimAt(`ally:${a.id}`, a.x, a.y, now));
    ctx.restore();
    ctx.font = "8px Pixelify Sans, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(20, 12, 40, .7)";
    const label = String(a.username || "").slice(0, 20); // (whole: a username is 20 at most)
    ctx.fillText(label, Math.round(a.x) + 1, Math.round(a.y) - 47);
    ctx.fillStyle = "#e8f6ff";
    ctx.fillText(label, Math.round(a.x), Math.round(a.y) - 48);
    // a small health bar under the name
    const w = 20, pct = Math.max(0, Math.min(1, a.hp / Math.max(1, a.max)));
    ctx.fillStyle = "rgba(20, 12, 40, .7)";
    ctx.fillRect(Math.round(a.x) - w / 2 - 1, Math.round(a.y) - 45, w + 2, 4);
    ctx.fillStyle = pct > 0.2 ? "#7dffb0" : "#ff6a6a";
    ctx.fillRect(Math.round(a.x) - w / 2, Math.round(a.y) - 44, Math.round(w * pct), 2);
    ctx.textAlign = "start";
  }
  /** The boss's danger zones (decision 84 A): each move in its boss's own colours (raid.js lookOf), its marks tiled
   * over the shape once they are drawn (BOSS_FX), and a thin red edge kept so danger still reads; a flash of its
   * bright colour as it lands. A pattern's second step waits (t below 0) until the first lands. */
  if (NET && NET.adventure) NET.window = () => ({ x: drawn.x, y: drawn.y, w: viewport.w, h: viewport.h }); // (what the window shows now: adventure-ui.js `seeing`)
  const zoneView = () => ({ x0: drawn.x - 16, y0: drawn.y - 16, x1: drawn.x + viewport.w + 16, y1: drawn.y + viewport.h + 16 });
  /** `part`: all of it (raids, and Adventure as it was); "under": the shape itself, before anybody is drawn; "edge": its
   * outline and signs again, faintly, over them. */
  function drawZones(now, part = BELOW ? "edge" : "all") {
    const view = zoneView();
    if (RFX && !(LAY && part === "edge")) RFX.ground(view);
    for (const z of v.zones || []) {
      if (z.waiting || (!z.landed && warnsOwn(z.move))) continue; // (its own drawer shows the warning, advboss-draw.js)
      const warn = !z.landed;
      if (OWN_FX && ADV && warn) bossArt(z.move, "land"); // (fetched while it warns, so its first strike has its picture)
      if (ours(z) && (warn || (z.kind !== "ring" && z.kind !== "sweep" && z.kind !== "orb"))) continue; // (groundwarn.js; a wave rolling or a ball flying is drawn here as ever)
      const own = OWN_FX && ADV && !z.heal ? lookOfMove(z.move, z.element) : null; // (own_effects: in the attack's own element; the red edge and the signs as ever)
      const look = own ? { fill: own.toneHex, hi: own.edgeHex } : z.look || raidLook(z.move) || lookOf(z.move); // (an Adventure foe's zones come in its own colours)
      let laid = null;
      if (GW && own && PATTERNED.has(z.kind) && groundOf(z.move, z.kind)) laid = GW.pattern(z);
      if (LAY && warn && z.kind !== "chain") laid = raidGround();
      if (OWN_FX && ADV && warn && part !== "edge" && (z.heal || harmless(z))) atFeet(z, now);
      if (GW && harmless(z)) {
        if (warn) { ctx.save(); ctx.beginPath(); zonePath(z, true, 0, view); if (hotAt) darkLine(3, 0.8); ctx.lineWidth = 1; ctx.strokeStyle = look.hi; ctx.stroke(); ctx.restore(); }
        continue;
      }
      const since = z.t - z.warn;
      // (stronger since the owner's phone shots, 2026-12-07: the old 0.3 tint was lost on the busy forest floor)
      const stay = z.stay || 0; // (one that stays burns on bright, then fades: raid_variants)
      if (RFX && !warn && z.kind === "chain") continue; // (its bolts: raidfx.js)
      const a = RFX && !warn && z.kind !== "ring" && z.kind !== "sweep" ? RFX.glow(z) : warn ? 0.46 + 0.22 * z.warnT + 0.06 * Math.sin(now / 70) : z.kind === "ring" || z.kind === "sweep" ? waveAlpha(since, waveOf(z)) : since < stay ? 0.55 + 0.1 * Math.sin(now / 90) : Math.max(0, 0.7 - (since - stay) * 1.2);
      if (a <= 0.01) continue;
      if (z.kind === "chain") { drawChain(z, warn, a, look, now); continue; }
      const k = warn ? 0 : Math.max(0, Math.min(1, since / waveOf(z))); // a ring's or sweep's wave, as it runs
      if (part === "edge" && (warn || z.kind !== "ring")) { // (whoever stands in it is seen whole)
        if (warn) { ctx.save(); ctx.beginPath(); zonePath(z, true, 0, view); ctx.lineWidth = 2; ctx.strokeStyle = rgba(look.hi, 0.4); ctx.stroke(); zoneSigns(z, now, 0.5); ctx.restore(); }
        continue;
      }
      ctx.save();
      if (laid && own && !warn && part !== "edge") { ctx.save(); ctx.globalAlpha = Math.min(1, a * 0.8); layGround(z, laid, view, z.kind === "ring" ? k : 1, false); ctx.restore(); }
      if (z.kind === "ring" && !warn) { // the wave itself: a band of its colour rolling out, red-edged
        const r = z.r0 + (z.r1 - z.r0) * k, gap = gapHalf(z.gap, r), wave = FORG && ours(z) ? FORG.ring() : { edge: "#e5484d", core: look.hi, band: look.hi };
        ctx.lineCap = "butt";
        ctx.lineWidth = RING_EXTRA * 2; ctx.strokeStyle = rgba(wave.band, a * 0.35); ctx.beginPath(); ctx.arc(z.x, z.y, r, z.gapAt + gap, z.gapAt - gap + Math.PI * 2); ctx.stroke(); // (all it strikes now, faint: its body and the creature's)
        for (const [w, col] of [[RFX ? 4 : 8, rgba(wave.edge, Math.min(1, a * 2))], [RFX ? 2 : 6, rgba(wave.core, Math.min(1, a * 2))]]) { // (with raid_fx a thin line where it is, its pieces rising along it)
          ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(z.x, z.y, r, z.gapAt + gap, z.gapAt - gap + Math.PI * 2); ctx.stroke();
        }
        if (own && part === "edge") rollOwn(z, r, gap, a, now, view);
        ctx.restore();
        continue;
      }
      ctx.beginPath();
      zonePath(z, warn, k, view);
      if (warn) { ctx.fillStyle = `rgba(46, 34, 47, ${0.3 * Math.min(1, a * 1.6)})`; ctx.fill("nonzero"); } // a dark wash first: the colour stands out on any ground
      if (v.adv && v.adv.place && v.adv.place.paper && !z.heal) { const k2 = Math.min(1, a * 1.6); if (!(z.r <= 20)) { ctx.fillStyle = `rgba(46, 34, 47, ${0.2 * k2})`; ctx.fill("nonzero"); } ctx.lineWidth = 7; ctx.strokeStyle = `rgba(46, 34, 47, ${0.9 * k2})`; ctx.stroke(); } // (prototype adv_boss_places: on the Blank Page's pale paper a darker fill and a dark edge, warning and strike alike)
      if (warn && hotAt) darkLine(hotIn(zoneBox(z, view)) ? 7 : 5); // (a thin dark rim outside the coloured line on every ground: sand and red rock swallowed it)
      ctx.fillStyle = rgba(warn ? look.fill : look.hi, a);
      ctx.fill("nonzero"); // (crossing parts join: every part is drawn the same way round, holes the other way)
      if (laid && warn) { if (LAY && part === "all") ctx.globalAlpha = 0.55; /* (over the creatures, in the dark: they show through) */ layGround(z, laid, view, frontAt(z.warnT, calm()), true); ctx.globalAlpha = 1; ctx.beginPath(); zonePath(z, true, 0, view); }
      if (warn && RFX) RFX.hints(z, view); // (the ground stirs, in the boss's element)
      const marks = warn && !RFX ? bossArt(z.move, "mark") : null;
      if (warn && !RFX) { bossArt(z.move, "land"); bossArt(z.move, "hit"); foeArt(z.move, "land"); foeArt(z.move, "hit"); } // fetched while it warns, so the first strike isn't missed
      if (marks) { // the move's own marks, on a grid fixed to the ground so they don't swim, inside the shape only
        ctx.save();
        ctx.clip("nonzero");
        const box = zoneBox(z, view), size = marks.img.height, step = Math.max(12, size + 4);
        const f = Math.floor(now / 120) % marks.frames;
        ctx.globalAlpha = 0.8 + 0.2 * z.warnT;
        if (z.kind === "circle" && size >= z.r * 1.5) { // a small spot gets one big sign of its own, in its middle (the owner, 2026-12-08: bolder)
          ctx.restore(); ctx.save(); ctx.globalAlpha = 0.85 + 0.15 * z.warnT;
          ctx.drawImage(marks.img, f * size, 0, size, size, Math.round(z.x - size / 2), Math.round(z.y - size / 2), size, size);
        } else for (let y = Math.floor(box.y0 / step) * step; y < box.y1; y += step) {
          for (let x = Math.floor(box.x0 / step) * step + ((y / step) % 2 ? step / 2 : 0); x < box.x1; x += step) {
            ctx.drawImage(marks.img, ((f + Math.abs(Math.round(x + y)) % marks.frames) % marks.frames) * size, 0, size, size, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
          }
        }
        ctx.restore();
      }
      if (warn) { ctx.lineWidth = 3; ctx.strokeStyle = rgba(look.hi, Math.min(0.9, a * 1.5)); ctx.stroke(); } // a bright rim in its own colour, so the shape's outline reads
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${v.adv && v.adv.redGround ? "255, 255, 255" : "229, 72, 77"}, ${Math.min(1, a * 2.4)})`; // the thin red edge (the owner, decision 84 A), on the rim; white where the ground itself is red (Adventure's Cíbola: a red edge is lost on it)
      if (!z.heal) ctx.stroke(); // (a foe's healing ring isn't a danger to you: no red edge)
      if (warn && part === "all") zoneSigns(z, now, a);
      ctx.restore();
    }
  }
  /** (own_effects) What hurts nobody (a heal, a banner, jars, a call for help): a sign at the foe's feet, never a danger's
   * red and never a filled ground: a ring closing round them as it comes, and pieces of its element drawn in to them. */
  function atFeet(z, now) {
    const L = lookOfMove(z.move, z.element), u = Math.max(0, Math.min(1, z.t / z.warn)), wide = Math.max(34, Math.min(64, z.r * 0.72)), n = Math.round(wide * 0.8);
    const dot = (x, y, w, h, c) => { ctx.fillStyle = "#2e222f"; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    for (let i = 0; i < u * n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / 2; dot(z.x + Math.cos(a) * wide - 2, z.y + Math.sin(a) * wide * 0.5 - 1, 4, 2, L.hotHex); }
    if (calm()) return;
    for (let i = 0; i < 14; i++) {
      const k = (now / 900 + ((i * 5) % 14) / 14) % 1, a = i * 0.449 + k * 0.9, r = wide * (1.6 - k);
      dot(z.x + Math.cos(a) * r - 1, z.y + Math.sin(a) * r * 0.5 - 1, 3, 3, i % 3 ? L.edgeHex : L.hotHex);
    }
  }
  /** (own_effects) In a raid: the ground of the element its boss's version is, in that version's colours, as a pattern; null until its picture is in. */
  function raidGround() {
    const el = raidElement(), who = v.raid ? `${v.raid.boss}/${v.raid.look}` : "", key = `${el}|${who}`;
    if (LAY.has(key)) return LAY.get(key);
    const img = want(groundFile(el === "dusk" ? FOG_TILE : el, "ground")); if (!img) return null;
    const c = document.createElement("canvas"); c.width = c.height = img.width;
    const g = c.getContext("2d", { willReadFrequently: true }), ramp = rampOf(el, who); g.fillStyle = ramp[1]; g.fillRect(0, 0, c.width, c.width); g.drawImage(img, 0, 0);
    dyeAll(g, ramp); // (in the version's own colours, and calm: fire blue, leaves red)
    LAY.set(key, { fill: ctx.createPattern(c, "repeat") }); return LAY.get(key);
  }
  /** A picture's dots laid on a ramp of six, darkest on darkest: most of it dark and quiet, a little of it bright, so whoever stands on it is seen. */
  function dyeAll(g, ramp) {
    const d = g.getImageData(0, 0, g.canvas.width, g.canvas.height), p = d.data, light = (i) => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11, all = []; for (let i = 0; i < p.length; i += 4) all.push(light(i));
    const by = all.slice().sort((a, b) => a - b), to = new Map(); by.forEach((l, i) => { const k = (i + 1) / by.length; if (!to.has(l)) to.set(l, ramp[k < 0.3 ? 0 : k < 0.75 ? 1 : k < 0.94 ? 2 : 3]); });
    for (let i = 0; i < p.length; i += 4) { const h = to.get(all[i / 4]); for (let k = 0; k < 3; k++) p[i + k] = parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16); }
    g.putImageData(d, 0, 0);
  }
  /** (own_effects) The element's ground inside a warning that reaches across the window, as far as its line has come (`u`): a
   * ring's from the middle out, "everywhere but here" closing in on the clear spot. One pattern fill a frame, cut to what is struck. */
  function layGround(z, laid, view, u, line) {
    ctx.save(); ctx.beginPath(); zonePath(z, true, 0, view); ctx.clip("nonzero");
    const round = (x, y, R) => { ctx.moveTo(x + R, y); ctx.arc(x, y, R, 0, Math.PI * 2); }, fronts = [];
    if (z.kind === "ring") {
      const lo = Math.max(0, Math.min(z.r0, z.r1) - RING_EXTRA), hi = Math.max(z.r0, z.r1) + RING_EXTRA;
      fronts.push([z.x, z.y, lo + (hi - lo) * u]); ctx.beginPath(); round(...fronts[0]);
    } else if (z.kind === "line" || z.kind === "half" || z.kind === "stripes") { // (along its way)
      const c = z.kind === "line" ? z.dx : Math.cos(z.angle), s = z.kind === "line" ? z.dy : Math.sin(z.angle), at = [[view.x0, view.y0], [view.x1, view.y0], [view.x0, view.y1], [view.x1, view.y1]].map(([x, y]) => (x - z.x) * c + (y - z.y) * s);
      const lo = z.kind === "line" ? -HIT_R : Math.max(z.kind === "half" ? -HIT_R : -1e9, Math.min(...at)), hi = z.kind === "line" ? z.len + HIT_R : z.kind === "half" ? (z.len || HALF_REACH) + HIT_R : Math.max(...at), far = lo + (hi - lo) * u;
      const side = (a, b) => [[a, -900], [b, -900], [b, 900], [a, 900]].forEach(([p, q], i) => ctx[i ? "lineTo" : "moveTo"](z.x + p * c - q * s, z.y + p * s + q * c));
      ctx.beginPath(); side(lo - 1, far); ctx.closePath(); ctx.fillStyle = laid.fill; ctx.fill();
      if (line) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); side(far - 2, far); ctx.closePath(); ctx.fill(); }
      ctx.restore(); return;
    } else if (z.kind !== "safe") { // (from its middle out, as far as it goes)
      const seen = Math.max(...[[view.x0, view.y0], [view.x1, view.y0], [view.x0, view.y1], [view.x1, view.y1]].map(([x, y]) => Math.hypot(x - z.x, y - z.y)));
      const own = { circle: z.r, cone: z.r, petals: z.r + z.pr * 1.5, spiral: SPIRAL_MAX + z.w, cross: z.len, bands: z.r0 + (z.n - 1) * z.apart + z.w / 2, sweep: z.len }[z.kind];
      fronts.push([z.x, z.y, (own == null || z.neg ? seen : Math.min(seen, own + HIT_R)) * u]); ctx.beginPath(); round(...fronts[0]);
    } else {
      for (const q of z.spots || [z]) {
        const far = Math.max(...[[view.x0, view.y0], [view.x1, view.y0], [view.x0, view.y1], [view.x1, view.y1]].map(([x, y]) => Math.hypot(x - q.x, y - q.y)));
        fronts.push([q.x, q.y, Math.max(q.r, far - (far - q.r) * u)]);
        ctx.beginPath(); ctx.rect(view.x0 - 32, view.y0 - 32, view.x1 - view.x0 + 64, view.y1 - view.y0 + 64); round(...fronts[fronts.length - 1]); ctx.clip("evenodd");
      }
      ctx.beginPath(); ctx.rect(view.x0 - 32, view.y0 - 32, view.x1 - view.x0 + 64, view.y1 - view.y0 + 64);
    }
    ctx.fillStyle = laid.fill; ctx.fill();
    if (line) { ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.beginPath(); for (const f of fronts) round(...f); ctx.stroke(); }
    ctx.restore();
  }
  /** (own_effects) The leviathan's crest of foam, at the front of what its warning has filled along a line: the long piece turned that way, cut to the lane. */
  function crests(now) {
    for (const f of (v.adv && v.adv.foes) || []) { // (the leviathan coming up, or down in the water: geysers behind it, one at each side)
      const s = f.show, b = s && s.splash; if (!b || s.leap || f.boss !== "tide_leviathan") continue;
      for (const [dx, late] of [[-54, 0], [54, 0.05]]) if (s.now - b.at >= late) drawBurst({ burst: BURSTS.splash, x: b.x + dx, y: b.y - 6, t: s.now - b.at - late, row: 0 });
    }
    const img = want(CREST.file); if (!img) return;
    for (const z of v.zones || []) {
      if (z.landed || z.waiting || z.kind !== "line" || lookNameOf(z.move) !== "sea") continue;
      const u = frontAt(Math.min(1, z.t / z.warn), calm()), at = (z.len + 2 * HIT_R) * u - HIT_R, w = Math.round(z.w + 2 * HIT_R), long = Math.min(CREST.w, Math.round(at + HIT_R)); if (long < 2) continue;
      ctx.save(); ctx.translate(Math.round(z.x), Math.round(z.y)); ctx.rotate(Math.atan2(z.dy, z.dx));
      ctx.drawImage(img, crestFrame(now) + CREST.w - long, 0, long, w, Math.round(at) - long, -Math.round(w / 2), long, w);
      ctx.restore();
    }
  }
  const crestFrame = (now) => (calm() ? 0 : Math.floor(now / CREST.ms) % CREST.frames) * CREST.w;
  /** The same crest bent round a ring that rolls (out, or in): slices of it side by side, a whole number of lengths round. */
  function crestRound(img, z, r, gap, now, view) {
    const long = Math.max(1, Math.round((2 * Math.PI * r) / CREST.h)) * CREST.h, n = Math.max(12, Math.round(long / 12)), sx = crestFrame(now), step = (2 * Math.PI) / n, wide = Math.ceil(2 * Math.PI * (r + 6) / n) + 1;
    for (let i = 0; i < n; i++) {
      const q = i * step, off = Math.abs(Math.atan2(Math.sin(q - z.gapAt), Math.cos(q - z.gapAt))); if (off < gap) continue;
      const x = z.x + Math.cos(q) * r, y = z.y + Math.sin(q) * r; if (x < view.x0 - 20 || x > view.x1 + 20 || y < view.y0 - 20 || y > view.y1 + 20) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(q + (z.r1 < z.r0 ? Math.PI : 0));
      ctx.drawImage(img, sx, (i * 12) % CREST.h, CREST.w, 12, -CREST.w + 8, -wide / 2, CREST.w, wide); ctx.restore();
    }
  }
  /** (own_effects) The rolling wave's own pictures, its element's, along the line where it strikes now, none in its way through. */
  function rollOwn(z, r, gap, a, now, view) {
    if (lookNameOf(z.move) === "crystal") { // (the Geode warden's: crystals growing outward along it, big and small gaps, the three kinds mixed; the same each time for the same ring)
      const img = SHARDS.map(want), k = (z.t - z.warn) / 0.8, bit = (i) => { const x = Math.sin((i + 1) * 127.1) * 43758.5; return x - Math.floor(x); };
      if (img.every(Boolean)) {
        const n = Math.max(8, Math.round((2 * Math.PI * r) / 21)); ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6);
        for (let i = 0; i < n; i++) {
          const q = ((i + 0.7 * (bit(i) - 0.5)) / n) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q); if (Math.abs(Math.atan2(Math.sin(q - z.gapAt), Math.cos(q - z.gapAt))) < gap + 8 / Math.max(8, r)) continue;
          const out = r - 4 + 6 * bit(i + 50), x = z.x + c * out, y = z.y + s * out; if (x < view.x0 - 20 || x > view.x1 + 20 || y < view.y0 - 20 || y > view.y1 + 20) continue;
          const grown = Math.min(2, Math.floor(k * 14 + bit(i + 90))), f = grown === 2 && !calm() && (Math.floor(now / 90) + i * 5) % 9 === 0 ? 3 : grown;
          ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(z.r1 < z.r0 ? q + Math.PI : q); ctx.drawImage(img[Math.floor(bit(i + 7) * 3)], f * 32, 0, 32, 32, -16, -16, 32, 32); ctx.restore();
        }
        ctx.restore(); return;
      }
    }
    if (lookNameOf(z.move) === "sea") { const img = want(CREST.file); if (img) { ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6); crestRound(img, z, r, gap, now, view); ctx.restore(); return; } }
    const f = fx("wave", fxElement(lookNameOf(z.move) || z.element)); if (!f) return;
    const n = Math.max(6, Math.round((2 * Math.PI * r) / 24)), frame = loopFrame("wave", f, now), from = z.gapAt + gap, all = 2 * (Math.PI - gap);
    ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6);
    for (let i = 0; i < n; i++) {
      const q = from + (all * (i + 0.5)) / n, c = Math.cos(q), s = Math.sin(q), x = z.x + c * r, y = z.y + s * r;
      if (x > view.x0 - 16 && x < view.x1 + 16 && y > view.y0 - 16 && y < view.y1 + 16) drawTurned(f, "wave", frame, x, y, { x: c, y: s });
    }
    ctx.restore();
  }
  /** What a warning says besides where it lands, its shape being `ctx`'s path: whether a jump clears it, the way through a
   * ring, which hop comes first. */
  function zoneSigns(z, now, a) {
    if (!z.heal && z.high === false) { // (Adventure's jump, advfoemoves.js attackHigh: a LOW attack wears a dashed edge in the jump button's blue: it can be jumped)
      ctx.setLineDash([5, 4]); ctx.lineDashOffset = -Math.floor(now / 90); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(143, 211, 255, ${Math.min(1, a * 2.2)})`; ctx.stroke(); ctx.setLineDash([]);
    } // (a HIGH one: one white double chevron over it, bosshints-draw.js warnSign)
    if (z.kind === "ring") { // the way through it: arrowheads going out, so it reads as the way out (ringshape.js)
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const [w, col] of [[4, "rgba(46, 34, 47, 0.7)"], [2, "rgba(255, 255, 255, 0.95)"]]) {
        ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath();
        for (const p of !(z.gap > 0) ? innerArrows(z, calm() ? 0 : z.t * 1.2) : gapArrows(z, calm() ? 0 : z.t * 1.6)) { const c = Math.cos(p.a), s = Math.sin(p.a); ctx.moveTo(p.x - c * 3 - s * 5, p.y - s * 3 + c * 5); ctx.lineTo(p.x + c * 3, p.y + s * 3); ctx.lineTo(p.x - c * 3 + s * 5, p.y - s * 3 - c * 5); }
        ctx.stroke();
      }
    }
    if (z.kind === "circle" && z.n) { // a numbered hop (Hop Trail): which lands first
      const lab = pixelNumber(String(z.n), "#ffffff");
      if (lab) { ctx.fillStyle = "rgba(46, 34, 47, 0.75)"; ctx.fillRect(Math.round(z.x - lab.width / 2) - 2, Math.round(z.y) - 7, lab.width + 4, 14); ctx.drawImage(lab, Math.round(z.x - lab.width / 2), Math.round(z.y) - 5); }
    }
  }
  /** Before a hit lands (raid_elements): while an attack warns, over my creature the boss's element with an arrow, up
   * and red when it hits my creature's element hard, down and blue when it doesn't hurt it much. Neither: nothing. */
  function drawStanding() {
    const me = v.me, r = v.raid;
    if (!r || !r.elements || !me || me.fainted || !(v.zones || []).some((z) => !z.landed && !z.waiting)) return;
    const how = standing(me.type, r.element).takes, img = how && want(`icon/type_${r.element}.png`);
    if (!img) return;
    const x = Math.round(me.x), y = Math.round(me.y) - 74, up = how === "strong";
    ctx.save();
    ctx.fillStyle = "rgba(27, 20, 32, .85)";
    ctx.fillRect(x - 14, y - 7, 28, 14); ctx.fillRect(x - 15, y - 6, 30, 12);
    ctx.drawImage(img, x - 13, y - 6, 12, 12);
    ctx.fillStyle = up ? "#f68181" : "#8fd3ff";
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 7 - i, y + (up ? i - 4 : 3 - i), i * 2 + 1, 1);
    ctx.fillRect(x + 6, y + (up ? 1 : -5), 3, 4);
    ctx.restore();
  }
  /** The outlines of what is about to land, drawn once more over everything an attack has just thrown up, so a warning
   * is never hidden (raid_fx). */
  function drawRims(view) {
    for (const z of v.zones || []) {
      if (z.landed || z.waiting || z.kind === "chain" || (FORG && ownsZone(z))) continue;
      const look = z.look || raidLook(z.move) || lookOf(z.move);
      ctx.save(); ctx.beginPath(); zonePath(z, true, 0, view);
      ctx.lineWidth = 3; ctx.strokeStyle = rgba(look.hi, 0.75); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(229, 72, 77, 0.95)"; ctx.stroke();
      ctx.restore();
    }
  }
  /** Chain Lightning (raid_variants): a ring round every creature, half its reach wide, so two rings touching means
   * the bolt will jump between them; the bolts themselves as it lands. */
  function drawChain(z, warn, a, look, now) {
    const who = [v.me, ...(v.allies || []).filter((x) => !x.out)].filter((f) => f && !f.fainted);
    ctx.save();
    for (const f of who) {
      const near = who.some((g) => g !== f && Math.hypot(g.x - f.x, g.y - f.y) <= z.r);
      ctx.beginPath(); ctx.arc(f.x, f.y, z.r / 2, 0, Math.PI * 2);
      ctx.fillStyle = rgba(near ? "#e5484d" : look.fill, a * (near ? 0.35 : 0.18)); ctx.fill(); if (hotAt) darkLine(4, 0.8);
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(near ? "#e5484d" : look.hi, Math.min(1, a * 1.4)); ctx.stroke();
    }
    for (let i = 0; i < who.length; i++) for (let j = i + 1; j < who.length; j++) {
      const p = who[i], q = who[j];
      if (Math.hypot(q.x - p.x, q.y - p.y) > z.r) continue;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 8); // a jagged bolt between them, flickering
      for (let k = 1; k < 6; k++) { const t = k / 6, jx = ((Math.floor(now / 60) * 7 + k * 13) % 9) - 4; ctx.lineTo(p.x + (q.x - p.x) * t + jx, p.y - 8 + (q.y - p.y) * t + jx * 0.6); }
      ctx.lineTo(q.x, q.y - 8);
      ctx.lineWidth = warn ? 1.5 : 3; ctx.strokeStyle = rgba(warn ? look.hi : "#ffffff", warn ? a * 0.8 : Math.min(1, a * 1.6)); ctx.stroke();
    }
    ctx.restore();
  }
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
  /** A move's own art (raid.js BOSS_FX lists what is drawn; nothing else is asked for): its strip and frame count. */
  /** An Adventure foe move's family strip (advfoefx.js), once drawn; asked for only when first needed (a strip not drawn
   * yet must not hold the arena's first picture back). */
  const foeArt = (move, part) => { const fam = ADV && FOE_FX && !OWN_FX ? familyOf(move) : null; const img = fam && want(fxFile(fam, part)); return img ? { img, frames: Math.max(1, Math.round(img.width / img.height)) } : null; };
  const bossArt = (move, part) => { const n = BOSS_FX[move] && BOSS_FX[move][part]; if (!n) return null; const img = want(`boss/fx/${move}_${part}.png`); return img ? { img, frames: n } : null; };
  /** An attack's own drawing with raid_fx: in the colours of the version the boss comes in when it was drawn for that
   * (BOSS_FX `ramp`); the Marid's older ones, in lightning's own colours, only while he is lightning. */
  const inVersion = new Map();
  const ownArt = (move, part) => {
    const row = BOSS_FX[move];
    if (!row || !row[part] || !(row.ramp || raidElement() === "spark")) return null;
    const a = bossArt(move, part);
    if (!a || !row.ramp) return a;
    const ramp = rampOf(raidElement(), `${v.raid.boss}/${v.raid.look}`), key = `${move}|${part}|${ramp.join()}`;
    if (!inVersion.has(key)) {
      const c = document.createElement("canvas"); c.width = a.img.width; c.height = a.img.height;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(a.img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height); recolour(d.data, ramp); g.putImageData(d, 0, 0);
      inVersion.set(key, { img: c, frames: a.frames });
    }
    return inVersion.get(key);
  };
  /** The part of the ground a zone can cover, cut to what is on screen. */
  function zoneBox(z, view) {
    const r = z.kind === "circle" ? z.r : z.kind === "petals" ? z.r + z.pr * 1.5 : z.kind === "spiral" ? SPIRAL_MAX + z.w : z.kind === "cross" || z.kind === "line" ? z.len
      : z.kind === "bands" ? z.r0 + (z.n - 1) * z.apart + z.w : z.kind === "cone" ? z.r : z.kind === "word" ? 200 : null;
    if (r == null) return view;
    return { x0: Math.max(view.x0, z.x - r), y0: Math.max(view.y0, z.y - r), x1: Math.min(view.x1, z.x + r), y1: Math.min(view.y1, z.y + r) };
  }
  /** A zone's shape as a path on the ground (world px), as large as it really hurts (hurtshape.js: a creature is struck
   * when its small body touches an attack, so the outline is the attack grown by that body). Raids drew the bare shapes,
   * 5 px too small and a rolling ring 9, until 2026-12-25. Only a sweep, which moves as it hurts, is worked out here. */
  function zonePath(z, warn, k, view) {
    if (attackPath(ctx, z, view)) return;
    if (z.kind !== "sweep") { ctx.arc(z.x, z.y, (z.r || 16) + HIT_R, 0, Math.PI * 2); return; }
    const w = z.w / 2 + HIT_R, len = z.len + HIT_R;
    if (warn) { ctx.moveTo(z.x, z.y); ctx.arc(z.x, z.y, len, Math.min(z.a0, z.a0 + z.turn), Math.max(z.a0, z.a0 + z.turn)); ctx.closePath(); return; }
    const a = z.a0 + z.turn * k, c = Math.cos(a), n = Math.sin(a);
    [[-HIT_R, -w], [len, -w], [len, w], [-HIT_R, w]].forEach(([p, q], i) => ctx[i ? "lineTo" : "moveTo"](z.x + p * c - q * n, z.y + p * n + q * c));
    ctx.closePath();
  }

  function drawCreature(side, now) {
    if (RAID && side === "foe") { if (!ADV) drawBoss(now); return; } // (Adventure's foes: adventure-draw.js)
    const c = v[side];
    const i = v.index[side];
    const f = team(side)[i];
    if (!f) return;
    if (c.fainted && (!c.act || c.act.t > 0.17)) return; // the faint cloud covers it from its 3rd frame; the next steps in shortly
    const winged = !!MD && !!drawingOf(f.look).anims.fly;
    const body = MD ? MD.pose(side, c, { winged, face: c.face }) : null; // (how it holds its body as it attacks: motiondraw.js; null: as always)
    if (c.under) { // underground: only the earth it pushes up shows, every few px
      const last = mounds[side];
      if (!last || Math.hypot(c.x - last.x, c.y - last.y) >= 11) { mounds[side] = { x: c.x, y: c.y }; play("burrow", null, c.x, c.y); }
      if (!(body && body.dig)) return; // (prototype "battle_motion": it is still going down into the ground where it stood)
    } else mounds[side] = null;
    const actT = c.act ? Math.min(7, Math.floor(c.act.t * 8)) / 8 : 0;
    const hurt = !!c.thrown || (!!c.act && c.act.kind === "hurt");
    const hit = feature("creatures_new_art") ? hits(`${side}|${i}`, hurt, c.act && !c.thrown ? c.act.t : 0, now, calm()) : null;
    // Walking when it moves (a winged creature flies its dashes), else breathing and now and then blinking.
    const blow = DRAWN.pose(side, f.look, c, i, body); // (its own drawn attack, where it has one: drawnattack.js)
    const turn = strides(side, f.look, blow || c.act || c.air || c.thrown || c.dashing || (body && body.fly) ? null : !!c.moving, now, (p) => creatureFrame(side, f, i, p));
    const pose = blow || turn || (body && body.fly && winged && !hit ? animAt(f.look, "fly", now) // (in the air on its own wings)
      : c.act && !c.air ? { anim: "idle", frame: 0, act: c.act.kind, t: actT, eyes: "open", hit }
      : c.air ? animAt(f.look, dashOf(f.look), now) : c.thrown ? { anim: "idle", frame: 0, act: "hurt", t: 0, eyes: "open", hit }
      : c.moving ? animAt(f.look, c.dashing ? dashOf(f.look) : "walk", now) : animAt(f.look, "idle", now, side === "me" ? 0 : 1));
    const img = creatureFrame(side, f, i, pose);
    const shadow = art.get("fx/shadow_m.png");
    // How high it is off the ground: up and down in a sky dive (fast up, a drop at the end), an arc when thrown.
    let lift = 0, spin = 0;
    if (c.air && !(body && body.own)) {
      const t = c.air.t, rise = c.air.rise || 0.5, sky = c.air.h || SKY; // (`h`: Adventure's jump, a small hop, advjump.js)
      lift = t < rise ? sky * (1 - (1 - t / rise) ** 2) : sky * (1 - ((t - rise) / (1 - rise)) ** 2);
    } else if (c.thrown) { lift = Math.sin(c.thrown.t * Math.PI) * 26; spin = c.thrown.t * Math.PI * 2 * (c.face < 0 ? -1 : 1); }
    if (body && img) for (const g of body.ghosts) stamp(img, f.look, g, now);
    ctx.save();
    if (c.grace && !(worn.on && c === v.me)) ctx.globalAlpha = Math.floor(now / 90) % 2 ? 0.45 : 1; // just stepped in: it can't be hit yet
    ctx.translate(Math.round(c.x + (body ? body.wx : 0)), Math.round(c.y + (body ? body.wy : 0)));
    const k = BODY();
    if (k !== 1) ctx.scale(k, k); // (smaller creatures: its shadow, body and lift with it)
    if (c.shrink) { ctx.scale(c.shrink.k, c.shrink.k); ctx.globalAlpha *= c.shrink.a; } // (prototype adv_boss_places: into a hole narrower than it is)
    if (shadow && !(c.act && c.act.kind === "faint") && !(body && body.shade <= 0)) {
      const sw = Math.round(shadow.width * (body ? body.shade : 1)), sh = Math.round(shadow.height * (body ? body.shade : 1));
      ctx.drawImage(shadow, -Math.round(sw / 2), -Math.floor(sh / 2), sw, sh);
    }
    if (body && (body.bx || body.by)) ctx.translate(Math.round(body.bx / k), Math.round(body.by / k)); // (off its spot for a moment as it attacks: its shadow stays, which is where it can be hit)
    if (lift) ctx.translate(0, -Math.round(lift));
    if (blow && blow.down) ctx.translate(0, blow.down); // (less movement asked for: its leap stays on the ground)
    if (spin) { ctx.translate(0, -BODY_UP); ctx.rotate(spin); ctx.translate(0, BODY_UP); }
    if (body && body.sink > 0) { ctx.beginPath(); ctx.rect(-FRAME, -FRAME * 2, FRAME * 2, FRAME * 2); ctx.clip(); ctx.translate(0, Math.round(body.sink)); } // (sunk into the ground: cut off at the ground line)
    if ((body && body.face ? body.face : c.face) < 0) ctx.scale(-1, 1);
    if (body) { // (in its own space, facing right: off its spot and up, turned round its middle, spun or squashed from its feet)
      if (body.alpha !== 1) ctx.globalAlpha *= body.alpha;
      ctx.translate(Math.round(body.dx), -Math.round(body.lift));
      if (body.turn) { ctx.translate(0, -BODY_UP); ctx.rotate(body.turn); ctx.translate(0, BODY_UP); }
      if (body.flip !== 1 || body.sx !== 1 || body.sy !== 1) ctx.scale(body.flip * body.sx, body.sy);
    }
    const lined = !!(img && side === "me" && NET && NET.rim && !(body && body.hide)), glassy = lined && isGlass(img); // (that skin: no line, its own rim a step brighter) // (one line round it, never two)
    if (lined && !glassy) NET.rim(ctx, img, FRAME); // (Adventure's dark levels, prototype adv_floors: a pale line round it; advfloorlight.js)
    if (img && !(body && body.hide)) drawLiving(ctx, img, f.look, now, glassy || (!lined && rimAt(side, c.x, c.y, now))); // (as drawImage(img, -FRAME / 2, -FRAME), with a colouring's particles)
    ctx.restore();
    const orbing = c.charging && c.charging.form === "orb" && fx("orb", moveById(c.charging.move).own ? c.type : moveById(c.charging.move).element || c.type);
    const heldK = HOLDING && !c.charging ? heldShare(side) : 0; // (a move held for its heavy version: it gathers power as it charges)
    const charge = !orbing && (c.charging || heldK > 0) && fx("charge", c.type);
    const up = BODY_UP * k; // its body's middle, at its size
    if (charge && heldK > 0) { ctx.globalAlpha = 0.35 + 0.65 * heldK; drawFx(charge, "charge", loopFrame("charge", charge, now), c.x, c.y - up); ctx.globalAlpha = 1; }
    else if (charge) drawFx(charge, "charge", loopFrame("charge", charge, now), c.x, c.y - up);
    if (orbing) { // an energy orb gathering in front of it
      ctx.globalAlpha = 0.35 + 0.65 * (c.charging.t || 0);
      drawFx(orbing, "orb", loopFrame("orb", orbing, now), c.x + c.face * 16 * k, c.y - up);
      ctx.globalAlpha = 1;
    }
    const has = (id) => c.statuses.some((s) => s.id === id);
    const guard = !DOMES && has("guard") && fx("guard");
    if (guard) drawFx(guard, "guard", loopFrame("guard", guard, now, 2, 3), c.x, c.y - up); // the bubble holds while the guard lasts
    const slow = has("slow") && fx("delay");
    if (slow) drawFx(slow, "delay", loopFrame("delay", slow, now), c.x, c.y - 70 * k);
    if (c.dashing && Math.random() < 0.5) play("dust", null, c.x - c.face * 8, c.y);
    // what the ground is doing to it (wet, burning...): two of its particles drifting round the upper body
    for (const s of c.statuses) {
      const img2 = s.ground && want(`battle/fx/status_${s.id}.png`);
      if (!img2) continue;
      const f2 = { img: img2, frames: Math.max(1, Math.round(img2.width / img2.height)) };
      for (let k = 0; k < 2; k++) {
        const a = now / 700 + k * Math.PI + (side === "me" ? 0 : 1);
        drawFx(f2, "status", loopFrame("status", f2, now + k * 240), c.x + Math.cos(a) * 13 * k, c.y - (30 + Math.sin(a * 1.3) * 8) * k);
      }
    }
  }

  /** Something in flight or landing: a shot (drawn a little off the ground, its shadow under it), a beam, an area. */
  const SHOTS = feature("shot_looks") ? shotDrawer({ want, lumAt: (x, y) => groundLum((tx, ty) => arena.tileAt(map, tx, ty), x, y) }) : null; // (prototype shot_looks: mine, my helpers' and a rival's, drawn as the foes' are)
  const trailAt = new Map(); // shot id -> where it last dropped a trail bit
  function drawFlying(p, now) {
    const lift = 12;
    const dir = p.dir || { x: 1, y: 0 };
    if (SHOTS && p.kind === "projectile") { // (which element's picture: as fx() picks it)
      const el = p.element && TYPES[p.element] ? p.element : OWN_FX ? fxElement(p.element) : "spark", orb = p.form === "orb";
      const high = orb && p.from ? Math.max(0, (SKY * BODY() - lift) * (1 - Math.hypot(p.x - p.from.x, p.y - p.from.y) / 90)) : 0; // (a sky orb comes down from the top of its hop)
      if (SHOTS.has(el) && SHOTS.shot(ctx, { id: p.id, element: el, x: p.x, y: p.y - lift - high, dx: dir.x, dy: dir.y, up: lift + high, friend: p.side !== "foe", big: orb }, now)) return;
    }
    if (p.kind === "projectile" && p.form === "orb") { // an energy orb: a big ball, not turned, its shadow under it
      const f = fx("orb", p.element);
      ctx.fillStyle = "rgba(0, 0, 0, .25)";
      ctx.fillRect(Math.round(p.x) - 6, Math.round(p.y) - 1, 12, 3);
      // (a sky orb's, thrown from the top of its hop: it starts up there and comes down over its first 90 px)
      const high = p.from ? Math.max(0, (SKY * BODY() - lift) * (1 - Math.hypot(p.x - p.from.x, p.y - p.from.y) / 90)) : 0;
      if (f) drawFx(f, "orb", loopFrame("orb", f, now), p.x, p.y - lift - high);
      const last = trailAt.get(p.id);
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 10) { trailAt.set(p.id, { x: p.x, y: p.y }); trails.push({ x: p.x, y: p.y - lift, t: 0, element: p.element }); }
      return;
    }
    if (p.kind === "projectile") {
      const f = fx("projectile", p.element);
      ctx.fillStyle = "rgba(0, 0, 0, .25)";
      ctx.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 1, 6, 2);
      if (!f) { ctx.fillStyle = "#fff"; ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y - lift) - 2, 4, 4); return; }
      const last = trailAt.get(p.id);
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 8) {
        trailAt.set(p.id, { x: p.x, y: p.y });
        if (last) trails.push({ x: p.x - dir.x * 7, y: p.y - lift - dir.y * 7, t: 0, element: p.element });
      }
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - lift));
      if (dir.x < 0) ctx.scale(-1, 1);
      ctx.rotate(Math.atan2(dir.y, Math.abs(dir.x))); // the art flies right: turned toward where it goes
      drawFx(f, "projectile", loopFrame("projectile", f, now), 0, 0);
      ctx.restore();
    } else if (p.kind === "beam") {
      const f = fx("beam", p.element);
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - lift / 2));
      if (dir.x < 0) ctx.scale(-1, 1);
      ctx.rotate(Math.atan2(dir.y, Math.abs(dir.x)));
      if (f) {
        const size = f.img.height;
        const k = loopFrame("beam", f, now);
        for (let at = 0; at < p.len; at += size) { // every copy on the same frame; the last cut to length
          const w = Math.min(size, p.len - at);
          ctx.drawImage(f.img, k * size, 0, w, size, Math.round(at), -size / 2, w, size);
        }
      } else { ctx.fillStyle = "rgba(255, 255, 255, .85)"; ctx.fillRect(0, -(p.width || 8) / 4, p.len, (p.width || 8) / 2); }
      ctx.restore();
    } else if (p.kind === "area" && VARIETY && (p.form === "ring" || p.form === "drop")) {
      // (a ring's waves and a drop's strike from above are drawn as effects when it lands: landing())
    } else if (p.kind === "area") {
      const f = fx("burst", p.element);
      if (f) { const k = frameAt(FX_INFO.burst, f.frames, (p.t || 0) * 900); if (k >= 0) drawFx(f, "burst", k, p.x, p.y); }
      else { ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * (1 - (p.t || 0))})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 20, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  // ----- the HUD -----
  const hud = { key: "", foe: null };
  /** Adventure: no foe is in the fight just now (the last one was beaten, or left behind). Its card stays as it was, with
   * its own health (none once it is beaten), till the next foe: it never blinks to an empty bar and back while foes come
   * and go (the owner, 2026-12-18: "screen jumping ... when it switches the health bar"). Null while one is. */
  function lastFoe() {
    if (!ADV || !v.adv) return null;
    if (v.adv.engaged !== null && v.adv.engaged !== undefined) { hud.foe = v.adv.engaged; return null; }
    const f = hud.foe === null ? null : v.adv.foes.find((x) => x.id === hud.foe && !x.leaving);
    return f ? { hp: f.hp, max: f.max } : { hp: 0, max: 1 };
  }
  /** (battle_stone, a group raid) The helpers' names and health on small tablets in the picture, and the seconds my shield
   *  still stands while my card is open. */
  let teamEl = null, shieldEl = null, teamHit = -1e9; // (teamHit: when a helper last lost health; long ago: their names are half as tall)
  function paintTeam(v) {
    if (!teamEl) {
      teamEl = h(`<div class="st-team"></div>`);
      shieldEl = h(`<div class="st-shield" hidden><i aria-hidden="true"></i><span></span><b></b></div>`);
      shieldEl.children[1].textContent = t("Shield");
      $(".lb-arena").append(teamEl, shieldEl);
      el.classList.add("has-team");
    }
    const who = v.allies || [];
    while (teamEl.children.length > who.length) teamEl.lastChild.remove();
    who.forEach((a, i) => {
      let row = teamEl.children[i];
      if (!row) { row = h(`<div class="st-mate" translate="no"><span></span><u><i></i></u></div>`); teamEl.append(row); }
      const pct = a.out || a.fainted ? 0 : Math.max(0, Math.min(100, Math.round((a.hp / a.max) * 100))), key = `${a.username}|${pct}|${a.out}`;
      if (row.dataset.key === key) return;
      if (row.dataset.pct && pct < Number(row.dataset.pct)) teamHit = performance.now();
      row.dataset.pct = String(pct);
      row.dataset.key = key;
      row.firstChild.textContent = a.username || "";
      row.title = `${a.username || ""} ${pct}%`;
      row.lastChild.firstChild.style.width = `${pct}%`;
      row.classList.toggle("low", pct <= 25);
      row.classList.toggle("out", !pct);
    });
    teamEl.classList.toggle("calm", performance.now() - teamHit > 4000);
    const left = Math.ceil(v.focus || 0), on = left > 0 && el.classList.contains("rp-on");
    if (shieldEl.hidden === on) shieldEl.hidden = !on;
    if (on && shieldEl.lastChild.textContent !== String(left)) shieldEl.lastChild.textContent = String(left);
  }
  function paintHud() {
    for (const side of ["me", "foe"]) {
      const c = v[side];
      const card = $(`.lb-card.${side}`);
      const f = team(side)[v.index[side]];
      const last = side === "foe" ? lastFoe() : null; // (Adventure, with no foe in the fight: the last one's own health)
      const hp = last ? last.hp : c.hp, max = last ? last.max : c.max;
      const pct = Math.max(0, Math.round((hp / max) * 100));
      const bar = card.querySelector(".hud-bar i");
      // another foe's health is shown at once: the bar slides only for the same foe's own gains and losses
      const whose = ADV && side === "foe" ? hud.foe : "";
      bar.style.transition = card.dataset.whose === String(whose) ? "" : "none";
      if (card.dataset.whose !== String(whose)) card.dataset.whose = String(whose);
      const wide = stone ? stone.fill(side, hp > 0 ? Math.max(0.02, hp / max) : 0) : `${pct}%`;
      if (bar.style.width !== wide) bar.style.width = wide;
      card.classList.toggle("low", pct <= (STONE ? 25 : 20));
      if (ADV && side === "foe") card.classList.toggle("nobody", hud.foe === null); // (nobody met yet: no name and no empty bar)
      const key = `${v.index[side]}|${c.type}${ADV ? `|${f.name}` : ""}`; // (Adventure: the foe fought changes)
      if (card.dataset.key !== key) {
        card.dataset.key = key;
        const who = card.querySelector(".lb-who");
        const own = f.name || (side === "foe" && (setup.mode === "friend" || setup.mode === "gym") && setup.rival ? setup.rival.name : "");
        who.textContent = own || (side === "me" ? t("Your creature") : setup.mode === "wild" ? t("Wild creature") : setup.practice ? t("Practice rival") : t("Rival"));
        if (own) who.setAttribute("translate", "no"); else who.removeAttribute("translate"); // a name is never translated
        // a long name on a small phone (84 px at 360 px wide): one size smaller before it is cut with … (the main chat's pick A)
        fitName(who);
        // The element's picture, made as an element: a friend's creature came from their device, so its
        // type is never put into HTML (and one the game doesn't have shows no picture).
        const elBox = card.querySelector(".lb-el");
        elBox.replaceChildren();
        if (isType(c.type)) {
          const img = iconEl(`type_${c.type}`, 16);
          img.title = t(TYPES[c.type].name);
          elBox.append(img);
        }
        // A hungry creature of the owner's fights weaker (prototype "hunger", battle.js fighter): said on its card.
        const hungry = card.querySelector(".lb-hungry");
        if (hungry) {
          hungry.hidden = !f.hungry;
          if (f.hungry) {
            hungry.innerHTML = icon(wantedFood(c).id, 16);
            hungry.append(t("Hungry: −{0}%", HUNGRY_PERCENT));
            hungry.title = t("Hungry: feed it to bring back its full strength.");
          }
        }
      }
      const pips = card.querySelector(".lb-pips");
      const alive = last ? [last.hp > 0] : v.teams[side].map((m) => m.hp > 0);
      const pk = alive.join();
      if (pips.dataset.k !== pk) {
        pips.dataset.k = pk;
        pips.innerHTML = STONE ? alive.map((up) => `<i class="sb-dot${up ? "" : " out"}"></i>`).join("") : alive.map((up) => icon(up ? "ui/pip_on" : "ui/pip_off", 16)).join("");
        pips.title = t("{0} of {1} still standing", alive.filter(Boolean).length, alive.length);
      }
    }
    if (STONE && RAID && !ADV) paintTeam(v);
    // The ground under the player's creature, and what it does: always two lines high (the full text in its
    // title), so the arena above never changes size as the creature walks from one ground to another.
    const under = TERRAIN[v.me.terrain], here = under && under.walk === false && under.shots === false ? null : under, tr = here && here.id === "rails" && v.adv && v.adv.place && v.adv.place.crossed ? { ...here, id: "rails_still", text: "No effect." } : here; // (nobody stands in a wall: on steps that go up over one, or on the way out through one, there is no ground to tell of) (prototype adv_boss_places: no cart runs on the rails of a boss's own room)
    const gk = tr ? tr.id : "";
    if (hud.ground !== gk) {
      hud.ground = gk;
      const box = $(".lb-ground");
      box.innerHTML = "";
      const trName = tr ? t(tr.name) : "", trText = tr && tr.text ? t(tr.text) : ""; // (translated whole, before its first sentence is taken: the catalogs hold whole texts)
      box.title = tr ? `${trName}: ${trText}` : "";
      if (tr) {
        const line = h(`<span class="lb-ground-in"></span>`);
        const sw = h(`<span class="lb-swatch"></span>`);
        const img = art.get(tr.art.fill);
        if (img) sw.style.backgroundImage = `url("${ART}${tr.art.fill}")`; else sw.style.background = PLACEHOLDER[tr.id] || "#777";
        const name = h(`<strong></strong>`);
        name.textContent = trName;
        line.append(sw, name);
        for (const [list, cls] of [[tr.likes || [], "up"], [tr.hinders || [], "down"]]) {
          for (const e of list) {
            const tag = h(`<span class="lb-tag ${cls}"><img class="px-icon" width="16" height="16" alt="" src="${ART}icon/type_${e}.png"></span>`);
            tag.title = cls === "up" ? t("Good for {0}", t(TYPES[e].name)) : t("Bad for {0}", t(TYPES[e].name));
            tag.append(cls === "up" ? "+" : "−");
            line.append(tag);
          }
        }
        // what it does: its first sentence (the ground's + and − already say which creatures it suits), the rest a tap
        // away, so nothing is cut on a small phone (the main chat, 2026-12-12) and the arena above never moves
        // (a sentence ends at . ! ? 。 ؟, or a clause at ; ؛ which is then left off)
        const full = trText, first = full.match(/^(.+?)(?:([.!?\u061f;\u061b])(?:\s|$)|([\u3002\uff01\uff1f\uff1b]))/u); // (。！？； need no space after)
        const stop = first ? first[2] || first[3] : "";
        const short = first && first[0].trim().length < full.trim().length ? first[1] + (/[;\u061b\uff1b]/u.test(stop) ? "" : stop) : full;
        const what = h(`<span class="muted"></span>`);
        what.textContent = short;
        line.append(what);
        box.append(line);
        const more = short !== full || STONE;
        box.classList.toggle("more", more);
        box.classList.remove("open");
        if (more) {
          line.append(h(`<span class="lb-more">${lineIcon("more", 16)}</span>`));
          const tip = h(`<span class="lb-ground-full" role="status"></span>`);
          tip.textContent = `${trName}: ${full}`;
          if (!STONE) box.append(tip);
          box.dataset.full = tip.textContent;
        }
        if (STONE) groundTablet(box, tr);
        box.setAttribute("role", more && !STONE ? "button" : "status");
        box.tabIndex = more && !STONE ? 0 : -1; // (on the stone screen it is a picture: a tap there walks, as anywhere in the window; the owner, 2026-12-29)
      }
    }
    // (written only when it changes: set every frame, even to the same, it made the browser lay the page out anew
    // each frame, 30-55 times a second in a battle)
    const combo = $(".lb-combo");
    if (combo.hidden !== !v.combo) combo.hidden = !v.combo;
    const comboText = v.combo ? `×${COMBO[Math.min(COMBO.length - 1, v.combo)]}` : "";
    if (v.combo && combo.textContent !== comboText) combo.textContent = comboText;
    const cards = $(".lb-hints"); // the hint cards picked up this battle
    if (cards.dataset.n !== String(v.hints)) {
      cards.dataset.n = String(v.hints);
      cards.hidden = !v.hints;
      cards.innerHTML = `${icon("hint")}`;
      cards.append(`×${v.hints}`);
      cards.title = t("Hint ({0})", v.hints);
    }
    paintMoves();
  }

  /** (battle_stone) The ground's tablet: only where the ground does something. Its name for two seconds, then its colour alone. */
  let groundTimer = 0;
  const GROUNDS_KEY = "tamkeen-grounds-told", groundsTold = () => { try { return (localStorage.getItem(GROUNDS_KEY) || "").split(",").filter(Boolean); } catch { return []; } };
  const groundsSeen = new Set(); // (its name the first time only, and never beside another line)
  function groundTablet(box, tr) {
    clearTimeout(groundTimer);
    box.classList.toggle("none", !tr.text || tr.text === "No effect.");
    const known = groundsTold(), quiet = !(v.adv ? v.adv.foes : [v.foe]).some((f) => f && !f.leave && !f.fainted && Math.hypot(f.x - v.me.x, f.y - v.me.y) < 180);
    if (says && box.dataset.full && !box.classList.contains("none") && !known.includes(tr.id) && quiet && !says.up() && !el.dataset.slot && (el.dataset.stone || "fight") === "fight") { // (a kind of ground met for the first time ever: what it does, once; after that on the satchel's page)
      try { localStorage.setItem(GROUNDS_KEY, [...known, tr.id].join()); } catch { /* said again another time */ }
      groundsSeen.add(tr.id);
      says.show(box.dataset.full, 5000);
    }
    const first = !groundsSeen.has(tr.id) && !(says && says.up());
    groundsSeen.add(tr.id);
    box.classList.toggle("small", !first);
    if (first) groundTimer = setTimeout(() => box.classList.add("small"), 2000);
  }

  // The four moves, in their places. Built once a creature steps in; their wait and reach are kept up to date.
  let moveEls = [];
  const charging = new Set(); // (cards_hand) the fingers whose card charges, or did: letting go is no second press
  // (prototype card_drag) a card dragged into the fight, and a played card's pixels going to the one over the creature
  const DRAG = HAND && feature("card_drag") ? newDrag({ box: $(".lb-moves"), arena: $(".lb-arena"), calm, cardOf: (i) => moveEls[i] && moveEls[i].btn.querySelector(".lh-card") }) : null;
  const PIXELS = DRAG ? newPixels({ wrap: el, calm, art: () => (STONE ? parseFloat(el.style.getPropertyValue("--art") || getComputedStyle(el).getPropertyValue("--art")) || 2 : ART_PX), build: (q) => { if (SHOWS) SHOWS.build(q); },
    aim: () => {
      if (!v || !viewport.w) return null;
      const r = canvas.getBoundingClientRect(), px = r.width / viewport.w, i = v.index.me, k = BODY(), top = v.me.y - headAt(team("me")[i], i).up * k, box = SHOWS && SHOWS.on() ? SHOWS.box() : null;
      const at = (x, y) => ({ x: r.left + (x - drawn.x) * px, y: r.top + (y - drawn.y) * px }), foot = box ? at(box.x + box.w / 2, box.y + box.h - 3 * k) : at(v.me.x, Math.max(drawn.y + 49 * k, top - 7 * k));
      return { x: foot.x, foot: foot.y, w: 33 * k * px, h: 45 * k * px, body: at(v.me.x, v.me.y - BODY_UP * k).y, asks: !!b.quiz || !!box, there: !!box };
    } }) : null;
  if (DRAG) fightBegan();
  /** Finger `id` let the card at `i` go: tapped, or (`far`) dragged, over the fight or not. Refused, a dragged one goes home, shaking
   * its head unless it only has to wait a moment (wish). */
  function playCard(i, id, far) {
    const held = charging.delete(id), mine = pressing && pressing.pointer === id ? pressing : null, m = moveEls[i];
    const heavy = !!(mine && mine.full), goes = !!m && (mine || !held) && canUse(m.place.slot);
    const out = far && DRAG.over(id);
    if (far && !goes) {
      if (mine) stopHold();
      if (m && (mine || !held) && !b.quiz && !b.aiming && !pausedBy) use(m.place.slot, heavy);
      if (wish) wish.hand = true;
      DRAG.home(id, !wish);
      return;
    }
    const flies = !out && goes && fliesUp(mine ? mine.slot : m.place.slot, heavy); // (asked before the move is used)
    const card = m && m.btn.querySelector(".lh-card"), r = !far && goes ? card.getBoundingClientRect() : null, at = far ? DRAG.take(id) : r && { x: r.left + r.width / 2, y: r.top + r.height / 2, w: card.offsetWidth };
    if (out) dragged();
    if (mine) { stopHold(); use(mine.slot, heavy); } else if (!held && m) use(m.place.slot);
    if (goes && !flies) PIXELS.go(card.pcArt, at, heavy ? "heavy" : out ? "drag" : "tap");
    else if (!goes && wish) wish.hand = true;
  }
  /** Whether this press opens a word card: the hand's card then flies up over the creature itself (cardtop.js), and no pixels leave it. */
  function fliesUp(slot, heavy) {
    if (!SHOWS || calm()) return false;
    if (heavy) return true;
    const s = v.moves.find((x) => x.id === b.mine[v.index.me].moves[slot]);
    return !!s && cardsFor(s, { fin: (v.adv && v.adv.finish) || null, own: CARDS || (ADV && feature("adv_cards")), free: !!v.adv && "finish" in v.adv }) > 0;
  }
  /** Whether a press of `slot` would set its move off now (use() has the last word). */
  const canUse = (slot) => {
    if (b.over || closed || b.quiz || b.aiming || quizShown || paused() || performance.now() < holdUntil) return false;
    const s = v.moves.find((x) => x.id === b.mine[v.index.me].moves[slot]);
    return !!s && s.ready && !tooFar(s) && !noFoe(s);
  };
  const unheld = (id) => { const m = moveEls.find((x) => x.id === id); if (m && m.btn.classList.contains("holding")) { m.btn.style.setProperty("--hold", "0"); m.btn.classList.remove("holding"); m.last = ""; if (marks) { marks.held(m.btn, false); marks.charging(m.btn, null); } } };
  const fingers = HAND ? handFingers({
    strips: () => moveEls.map((m) => { const r = m.btn.getBoundingClientRect(); return r.width ? r : { left: 1e6, right: 1e6, top: 0, bottom: 0 }; }), // (an empty place isn't in the hand)
    can: (i) => !!(moveEls[i] && moveEls[i].id),
    drag: DRAG && {
      start: (i, id, ...at) => {
        if (charging.has(id) && !(pressing && pressing.pointer === id)) return false; // (held to the full in the hand: it has gone off)
        if (!DRAG.start(i, id, ...at)) return false;
        if (pressing && pressing.pointer === id) { pressing.drag = true; pressing.moved = performance.now(); unheld(pressing.id); }
        return true;
      },
      move: (id, x, y) => { if (pressing && pressing.pointer === id && Math.hypot(x - (pressing.x || 0), y - (pressing.y || 0)) > 3) Object.assign(pressing, { x, y, moved: performance.now() }); DRAG.move(id, x, y); },
      over: DRAG.over, home: DRAG.home,
    },
    hold: (i, id) => { if (press(moveEls[i].place.slot, { pointer: id })) charging.add(id); },
    drop: (id) => { charging.delete(id); if (pressing && pressing.pointer === id) letGo(true); },
    play: DRAG ? (i, id, far) => playCard(i, id, far) : (i, id) => { const held = charging.delete(id); if (pressing && pressing.pointer === id) letGo(); else if (!held && moveEls[i]) use(moveEls[i].place.slot); },
    lift: (list) => moveEls.forEach((m, i) => m.btn.classList.toggle("lifted", list.includes(i))) || askSeals(list),
  }) : null;
  if (HAND) {
    const box = $(".lb-moves");
    box.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || b.aiming || (paused() && !resting())) return; // (the aim moment: a card dragged aims, as the buttons do, buildMoves)
      if (!fingers.down(e.pointerId, e.clientX, e.clientY, performance.now())) return;
      e.preventDefault();
      try { box.setPointerCapture(e.pointerId); } catch { /* it still ends on pointerup */ }
    });
    box.addEventListener("pointermove", (e) => fingers.move(e.pointerId, e.clientX, e.clientY, performance.now()));
    box.addEventListener("pointerup", (e) => fingers.up(e.pointerId, e.clientX, e.clientY, performance.now()));
    box.addEventListener("pointercancel", (e) => fingers.cancel(e.pointerId));
    box.addEventListener("lostpointercapture", (e) => fingers.cancel(e.pointerId)); // (after pointerup there is nothing left to cancel)
  }
  function buildMoves() {
    const box = $(".lb-moves");
    if (fingers) fingers.clear();
    box.innerHTML = "";
    const me = b.mine[v.index.me];
    moveEls = PLACES.map((place) => {
      const id = me.moves[place.slot];
      // a banner in its element's colour: the button or key at its round end, the name, then the element in a pill and
      // the move's power (or its wait, or why it can't be used now), its picture by the slanted end
      const btn = h(`<button type="button" class="lb-move"><span class="lb-key"></span>
        <span class="lb-mt"><strong></strong><span class="lb-sub"><span class="lb-pill"></span><span class="lb-cd"></span></span></span>
        <span class="lb-mi"></span></button>`);
      if (HAND) { // (its picture and its seal lie on the card's own; its strength and its rest time at the foot)
        const card = h(`<span class="lh-card"><i class="lh-pic"></i><i class="lh-seal"></i></span>`);
        card.append(btn.querySelector(".lb-mt"), btn.querySelector(".lb-key"));
        card.querySelector(".lb-sub").append(h(`<span class="lh-rest"></span>`));
        btn.replaceChildren(card);
      }
      if (!id) { btn.disabled = true; btn.classList.add("empty"); box.append(btn); return { btn, id: null, place }; }
      const m = moveById(id);
      const element = elementOf(m, me);
      if (element) btn.classList.add(`el-${element}`);
      if (HAND) dressHand(btn.querySelector(".lh-card"), m, element, me);
      else btn.querySelector(".lb-mi").innerHTML = icon(moveIcon(m), 32);
      btn.querySelector("strong").textContent = m.name;
      // the pill: the element's name (a move of no element: its style, "Guard", "Strike"...)
      btn.querySelector(".lb-pill").textContent = element ? TYPES[element].name : MOVE_STYLES[m.style].name;
      btn.title = `${moveLine(m)}. ${moveHelp(m)}`;
      // what it is for, its shape and its range ("ATK · Beam · Long", prototype "move_labels"): in its title only, not a
      // third line on the button (the owner, 2026-12-12: the text didn't fit; two lines, nothing cut)
      if (feature("move_labels")) btn.title = `${moveTagText(m, true)}. ${btn.title}`;
      if (HOLDING && hasHeavy(m)) { // an empty charge track along its bottom: it can be held, and it fills as it is (the owner's pick B, 2026-12-12)
        (btn.querySelector(".lh-card") || btn).append(h(`<span class="lb-charge" aria-hidden="true"><i></i></span>`));
        btn.classList.add("can-hold");
        btn.title += ` ${t("Hold it to make it stronger.")}`;
        if (!HAND) btn.addEventListener("pointerdown", (e) => {
          if (e.button !== 0 || !press(place.slot, { pointer: e.pointerId })) return;
          try { btn.setPointerCapture(e.pointerId); } catch { /* it still ends on pointerup */ }
        });
        const up = (e) => { if (!HAND && pressing && pressing.pointer === e.pointerId) { pressEnded = performance.now(); letGo(e.type === "pointercancel"); } };
        btn.addEventListener("pointerup", up);
        btn.addEventListener("pointercancel", up);
      }
      // Manual aim: in the aim moment, press a move's button and drag the way the move should go; letting go fires it
      btn.addEventListener("pointerdown", (e) => {
        if (!AIM_SWITCH || !manualAim || !b.aiming || paused() || (e.pointerType === "mouse" && e.button !== 0)) return;
        btnAim = { id: e.pointerId, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, moved: false };
        try { btn.setPointerCapture(e.pointerId); } catch { /* it still ends on pointerup */ }
      });
      btn.addEventListener("pointermove", (e) => {
        if (!btnAim || btnAim.id !== e.pointerId) return;
        btnAim.cx = e.clientX; btnAim.cy = e.clientY;
        if (Math.hypot(btnAim.cx - btnAim.x0, btnAim.cy - btnAim.y0) > 10) btnAim.moved = true;
        if (btnAim.moved) aimNow();
      });
      const btnAimUp = (e) => {
        if (!btnAim || btnAim.id !== e.pointerId) return;
        if (e.type === "pointerup" && b.aiming) { btnAim.cx = e.clientX; btnAim.cy = e.clientY; aimNow(); shoot(); btnAimEnded = performance.now(); }
        btnAim = null;
      };
      btn.addEventListener("pointerup", btnAimUp);
      btn.addEventListener("pointercancel", btnAimUp);
      // (a press already went off from pointerdown/up: the click that follows it is not another press)
      btn.addEventListener("click", (e) => {
        if (HAND && e.detail > 0) return; // (a finger or the mouse: the hand has heard it already)
        if (HOLDING && e.detail > 0 && performance.now() - pressEnded < 500) return;
        if (performance.now() - btnAimEnded < 500) return; // (it fired as the drag let go)
        use(place.slot);
      });
      box.append(btn);
      return { btn, id, place, element, last: "" };
    });
    paintKeys();
    if (nameRoom) for (const m of moveEls) { for (const q of m.btn.querySelectorAll(HAND ? ".lb-mt, .lb-sub" : ".lb-mt")) nameRoom.observe(q); } // (its room changes as the keys and the pill come in)
    fitAll();
  }
  /** (cards_hand) The pictures of move `m`'s card: its frame glows in its element, or its creature's where it has none. */
  function dressHand(card, m, element, me) {
    if (!cardsLoaded()) { loadCards(loadImage).then((ok) => { if (ok && card.isConnected) dressHand(card, m, element, me); }); return; }
    const glow = element || (me && me.type) || "", own = backsOn() ? wornBack(getGame()).art : "";
    const art = card.pcArt = { face: ["card_blank_ready", glow], lit: ["card_blank_lifted", glow], back: backName(element, own, glow), pic: [pictureFor(m, element)],
      seal: [`miniseal_${element || "none"}`], sign: m.power > 0 ? (m.kind === "guard" ? "sign_block" : "sign_hit") : "", wait: "sign_rest" }; // (cardmorph-ui.js draws it from these)
    card.classList.toggle("lh-signed", !own && art.back[0] !== "card_blank_resting");
    for (const [k, v] of Object.entries(art)) card.style.setProperty(`--lh-${k}`, v ? partUrl(...[].concat(v)) : "none");
    const pic = part(...art.pic), at = pic && picIn(pic, pxOf(art.pic[0]));
    if (PIXELS) PIXELS.warm(art);
    if (at) card.style.setProperty("--lh-picsize", `calc(${at.w} * var(--lh-px)) calc(${at.h} * var(--lh-px))`);
  }
  /** (cards_hand) A card that rests lies face down, low in the hand, its seconds on its back; it rises and turns over as
   * it gets ready (TURN_S before, so its face is there when it can be played). */
  const TURN_S = 0.2;
  function rest(m, resting) {
    if (!!m.resting === resting) return;
    m.resting = resting;
    const turn = () => m.btn.classList.toggle("resting", !!m.resting);
    if (m.shown) turnOver(m.btn.querySelector(".lh-card"), turn, calm()); else turn();
    m.shown = true;
  }
  // Why a move can't be used, said on its button.
  const WHY = { stunned: "Stunned", "used up": "Used up", fainted: "", busy: "", over: "" };
  const marks = HAND && STONE && feature("card_marks") ? cardMarks(el, { words: WORDS, magic: WORDS && MAGIC }) : null; // (prototype card_marks: too far, asks a card, how far until then)
  const LINES = WORDS ? newLines({ say: (text, ms) => el.stSay(text, ms), hush: (text) => says.hush(text), holds: (text) => says.holds(text), store: (() => { try { return localStorage; } catch { return null; } })() }) : null;
  function paintMoves() {
    if (SHOWS && SHOWS.morphs && b.quiz && b.quiz.card) return; // (the hand stays as it was pressed: its card becomes the word card)
    for (const m of moveEls) {
      if (!m.id || m.full || (pressing && pressing.id === m.id && !(pressing.drag && !pressing.full && !m.btn.classList.contains("holding")))) continue; // (a button held down says what it is charging: holdTick; one just filled, showFull)
      const s = v.moves.find((x) => x.id === m.id);
      if (!s) continue;
      const cooling = s.why === "cooldown" || s.left > 0;
      const share = cooling ? Math.min(1, s.left / Math.max(0.01, s.total)) : s.ready ? 0 : 0.35;
      const fin = s.finish && v.adv && v.adv.finish ? v.adv.finish : null; // (Adventure, prototype adv_finishers: the foe aimed at is worn down, every attack is the finishing move)
      const vs = v.raid && v.raid.elements && m.element ? raidMatchup(m.element, v.raid.element) : 1; // (raid_elements: this move against this boss)
      const key = `${Math.round(share * 50)}|${s.why}|${s.inRange}|${s.uses}|${vs}${fin ? `|fin${fin.need - fin.got}` : ""}${s.ups ? `|${s.ups.join()}` : ""}${HAND ? `|${s.total}` : ""}`;
      if (key === m.last) continue;
      if (!m.last || m.last === "holding") m.cdNow = null; // (a held button wrote its own words there)
      m.last = key;
      if (ADV) {
        m.btn.classList.toggle("finish", !!fin);
        const pill = m.btn.querySelector(".lb-pill"), own = pill.dataset.own || (pill.dataset.own = pill.textContent);
        const says = fin ? t("Finish") : own;
        if (pill.textContent !== says) pill.textContent = says;
        const ups = (s.ups || []).join(); // (prototype adv_move_ups: the items that sit on this attack, small, in its corner)
        if ((m.ups || "") !== ups) {
          m.ups = ups;
          m.btn.querySelector(".lb-ups")?.remove();
          if (ups) {
            const row = SEALS ? waxRow(s.ups) : h(`<span class="lb-ups"></span>`);
            if (!SEALS) for (const id of s.ups) { const im = h(`<img alt="">`); im.src = `game-art/${shownFile(`adventure/items/${iconOf(id)}.png`)}`; im.alt = im.title = t(itemById(id).name); row.append(im); }
            (m.btn.querySelector(".lh-card") || m.btn).append(row);
          }
          m.btn.classList.toggle("has-ups", !!m.btn.querySelector(":scope > .lb-ups"));
        }
      }
      m.btn.style.setProperty("--cd", String(share));
      m.btn.classList.toggle("waiting", !s.ready);
      if (HAND) rest(m, s.why === "cooldown" && s.left > TURN_S);
      m.btn.classList.toggle("far", s.ready && s.inRange === false);
      // beside the pill: its wait (a clock and the seconds), or why it can't be used now, or else its power
      const cd = m.btn.querySelector(".lb-cd"), put = (words, clock = false) => { const now = `${clock}|${words}`; if (m.cdNow === now && m.cdIn === cd) return; m.cdNow = now; m.cdIn = cd; if (clock) cd.innerHTML = `${icon("clock")} ${words}`; else cd.textContent = words; }; // (written only when it changes: every write lays the page out again)
      const mv = moveById(m.id), farOff = !!marks && s.inRange === false && !fin && s.ready; // (card_marks: the mark over the picture says "Too far", here stays its power)
      if (marks && fin && !WORDS) put(t("Finish"));
      else if (farOff || (marks && fin)) put(mv.power > 0 ? String(s.power ?? mv.power) : "");
      else if (fin) put(t("1 card"));
      else if (s.why === "cooldown") put(Math.ceil(s.left), true);
      else if (WHY[s.why] === undefined && s.inRange !== false && (s.uses === null || s.uses === undefined) && (mv.kind === "attack" || (HAND && mv.power > 0))) put(String(s.power ?? mv.power)); // (its power: the number alone)
      else put(WHY[s.why] !== undefined ? t(WHY[s.why]) || ""
        : s.inRange === false ? t("Out of range") : s.uses !== null && s.uses !== undefined ? `×${s.uses}` : ""); // (uses left: ×2)
      if (HAND) {
        const rests = m.btn.querySelector(".lh-rest"), secs = s.total > 0 ? String(Math.max(1, Math.round(s.total))) : "";
        if (rests.textContent !== secs) rests.textContent = secs;
        m.btn.classList.toggle("says", !!cd.textContent && !/^\d+$/.test(cd.textContent)); // (words instead of numbers: why it can't be used now)
        sayFit(m.btn, cd);
      }
      m.btn.classList.toggle("vs-strong", vs > 1 && mv.kind === "attack");
      m.btn.classList.toggle("vs-weak", vs < 1 && mv.kind === "attack");
    }
    if (marks) marks.paint(moveEls, v, { own: CARDS || (ADV && feature("adv_cards")), nobody: !!(v.foe && v.foe.none) && !(v.adv && v.adv.foes.some((f) => !f.hidden && !f.leaving && Math.abs(f.x - v.me.x) < 170 && Math.abs(f.y - v.me.y) < 150)) });
    if (marks && el.dataset.stone === "fight" && !b.quiz && v.time > 4 && !WORDS) sayOnce(el, v, CARDS || (ADV && feature("adv_cards")));
    if (WORDS && el.stSay && el.dataset.stone === "fight" && !b.quiz && !paused()) LINES.tick(v, { own: CARDS || (ADV && feature("adv_cards")), free: !!v.adv && "finish" in v.adv, hand: moveEls.filter((m) => m.id && moveById(m.id).kind === "attack").map((m) => ({ name: t(moveById(m.id).name), element: m.element })) });
  }

  /** A creature's name in the header: on a small phone (84 px for it at 360 px wide) a long one steps down a size or two
   * before it is cut with … (the main chat's pick A, 2026-12-11). Measured again once the pixel font is in: a name that
   * fitted in the stand-in font may not in the real one. */
  // (`once`: the same words in the same room, fitted already: left as they are. Every card that opens or goes asks for all of
  // them again, and each size tried lays the page out anew)
  const fitted = new WeakMap(); let fonts = 0;
  const once = (s, fit) => { const as = () => `${s.textContent}|${s.clientWidth}|${s.clientHeight}|${fonts}`; if (fitted.get(s) === as()) return; fit(); fitted.set(s, as()); };
  const fitOne = (who) => { if (!who.isConnected || !who.clientWidth) return; once(who, () => fitName1(who)); };
  const fitName1 = (who) => { who.style.fontSize = who.style.fontFamily = ""; for (const k of ["0.85em", "0.72em", ...(SAME ? ["0.6em"] : [])]) { if (who.scrollWidth <= who.clientWidth) return; who.style.fontSize = k; } if (STONE && who.scrollWidth > who.clientWidth) { who.style.fontFamily = "var(--ui-font)"; for (let px = parseFloat(getComputedStyle(who).fontSize); px > 7 && who.scrollWidth > who.clientWidth;) who.style.fontSize = `${px -= 0.5}px`; } };
  /** A move's name: a size or two smaller, and if it still doesn't fit, on two lines; never cut (the owner, 2026-12-12). */
  const fitMove = (s) => { if (s.isConnected && s.clientWidth) once(s, () => fitMoveName(s)); };
  const fitMoveName = (s) => {
    // (the text's own width, not scrollWidth: that rounds, and a name a pixel too wide was cut with … unnoticed)
    const fits = () => { const r = document.createRange(); r.selectNodeContents(s); return r.getBoundingClientRect().width <= s.getBoundingClientRect().width; };
    s.style.fontSize = s.style.hyphens = s.style.overflowWrap = ""; s.classList.remove("wrap");
    if (HAND) { // (one line down to 12 px, then two lines split at a space, then a narrower letter for one long word)
      s.classList.remove("slim");
      const whole = () => { const r = document.createRange(); r.selectNodeContents(s); const n = r.getClientRects(); return s.scrollWidth <= s.clientWidth && s.scrollHeight <= s.clientHeight + 1 && n.length > 0; };
      for (const k of ["15px", "13px", "12px"]) { s.style.fontSize = k; if (whole()) return; }
      s.classList.add("wrap");
      if (whole()) return;
      if (marks) for (const k of ["11px", "10px", "9px"]) { s.style.fontSize = k; if (whole()) return; } // (card_marks: every name in the pixel letters, a long one smaller)
      s.classList.add("slim");
      for (const k of ["12px", "11px", "10px", "9px"]) { s.style.fontSize = k; if (whole()) return; }
      s.style.fontSize = "10px"; s.style.hyphens = "auto"; s.style.overflowWrap = "anywhere"; // (one word longer than the card, "Сфокусированный": on two lines)
      return;
    }
    for (const k of ["0.85em", "0.75em"]) { if (fits()) return; s.style.fontSize = k; }
    if (!fits()) s.classList.add("wrap");
  };
  /** "Auto" in a long language (Automático) on its small button: the words get smaller till they fit. */
  const fitAim = () => { // (its word whole on the button: smaller, and in the app's narrower letters before it gets too small to read)
    const tog = $(".lb-aimtog"), s = tog && tog.querySelector("span"); if (!STONE || !s || !tog.clientWidth) return;
    tog.style.fontSize = s.style.fontFamily = ""; const from = Math.floor(parseFloat(getComputedStyle(tog).fontSize)), over = () => s.getBoundingClientRect().width > tog.clientWidth - 4;
    for (const [face, min] of [["", 9], ["var(--ui-font)", 7]]) { s.style.fontFamily = face; for (let px = from; px >= min; px--) { tog.style.fontSize = px === from ? "" : `${px}px`; if (!over()) return; } }
  };
  const fitAll = () => requestAnimationFrame(() => { // (next frame: never inside the observer's own pass)
    sayRooms++; if (HAND) for (const m of moveEls) { const cd = m.btn.querySelector(".lb-cd"); if (cd) sayFit(m.btn, cd); }
    for (const w of el.querySelectorAll(".lb-who")) fitOne(w);
    for (const s of el.querySelectorAll(".lb-move strong")) fitMove(s);
    const tog = $(".lb-aimtog"); if (tog && tog.clientWidth) once(tog, fitAim);
  });
  // again when the header's size changes (it settling, a phone turned) and when a font comes in (the pixel font is
  // fetched when first used, so a name measured in the stand-in font may not fit in the real one)
  const nameRoom = typeof ResizeObserver === "function" ? new ResizeObserver(fitAll) : null;
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => { saySizes.clear(); fonts++; fitAll(); });
  let namesAt = 0;
  function fitName(who) {
    const card = who.closest(".lb-card");
    if (nameRoom && card && !card.dataset.fits) { card.dataset.fits = "1"; nameRoom.observe(card); }
    requestAnimationFrame(() => fitOne(who));
  }
  /** "Power 45" (or "Heavy 80") beside a move's pill, its words and its number apart: on a narrow button (a 360 px
   * phone, app.css @container lb-mt) the words give way and the number always shows whole. */
  function numbered(el, line, n) {
    const text = t(line, n), num = String(n), at = num ? text.indexOf(num) : -1;
    if (at < 0) { el.textContent = text; return; }
    const word = (s) => { const w = document.createElement("span"); w.className = "lb-pw"; w.textContent = s; return w; };
    const b = document.createElement("span"); b.className = "lb-pn"; b.textContent = num;
    el.replaceChildren(...[text.slice(0, at), null, text.slice(at + num.length)].map((s) => (s === null ? b : s.trim() ? word(s) : null)).filter(Boolean));
  }

  // What each place's button is called on this device: the controller's button, the key, or nothing (a finger).
  let device = matchMedia("(pointer: coarse)").matches ? "touch" : "keys";
  function keyLabel(place) {
    if (device === "pad") {
      const full = fullMap(controllerSetting());
      const input = full.battle && full.battle[place.action];
      if (!input) return "";
      const { kind, standard } = padStyle();
      const face = { b0: "a", b1: "b", b2: "x", b3: "y" }[input];
      return `<b class="pl-key${kind === "xbox" && face ? ` pl-${face}` : ""}" translate="no">${inputName(input, kind, standard)}</b>`;
    }
    if (device === "keys") return `<b class="pl-key" translate="no">${place.keys[0].toUpperCase()}</b>`;
    return "";
  }
  function paintKeys() {
    el.dataset.device = device; // (the Jump bar shows its key by it: css/stone.css)
    for (const m of moveEls) m.btn.querySelector(".lb-key").innerHTML = keyLabel(m.place);
    for (const [i, btn] of quizButtons.entries()) btn.querySelector(".lb-key").innerHTML = keyLabel(PLACES[i]);
    // (no help paragraph under the moves: the owner, 2026-12-12, "All this text at the bottom is unnecessary and feels
    // cluttered"; each move button shows its key, and the satchel's and the Waystone's button says what it does)
  }
  function setDevice(d) { if (d !== device) { device = d; paintKeys(); } }

  // ----- the question: the action freezes until it is answered or the 5 seconds run out -----
  let quizButtons = [];
  let quizShown = null;     // the quiz being shown
  let holdUntil = 0;        // after an answer the world waits a moment, so the right answer can be seen
  // A raid's question sits where the moves are; on a short screen whose moves start low it moves up just enough to stay
  // whole (over the bottom of the arena rather than off the screen).
  /** The question's box put away (battle_same: the picture has the whole place again). */
  function shutQuiz() {
    $(".lb-quiz").hidden = true; $(".lb-side").classList.remove("asking");
    if (DOCKED) { el.classList.remove("rp-on"); $(".lbq-cancel")?.remove(); }
  }
  function showQuiz(quiz) {
    quizShown = quiz;
    const q = quiz.q;
    const boss = RAID && bossMove(quiz.move);
    const m = quiz.stone ? { ...moveById("tackle"), name: t(trickText().who) } : boss ? { ...boss, name: t(boss.name), icon: "move_attack" } : moveById(quiz.move);
    const box = $(".lb-quiz");
    box.innerHTML = "";
    if (WALK) { const side = $(".lb-side"), moves = $(".lb-moves"); box.style.minHeight = `${side.clientHeight - moves.offsetTop}px`; } // (at least the moves' place, to the foot: CSS .lb-quiz.dock)
    // Who is attacking, at the top (the owner: "when answering it should show who is attacking, the player or the
    // opponent"): your creature and "You attack", or theirs and "… attacks: defend!", so a right answer is clearly a
    // hit or a block.
    const attacker = quiz.side === "foe" ? "foe" : "me";
    const panel = h(`<div class="lbq">
      <div class="lbq-turn ${attacker}"><canvas class="lbq-pic" width="${FRAME}" height="${FRAME}" aria-hidden="true"></canvas>
        <span class="lbq-turn-text"><strong class="lbq-who"></strong><span class="lbq-why"></span></span></div>
      <div class="lbq-head"><span class="lbq-move"></span><span class="lbq-left" translate="no"></span></div>
      <div class="lbq-bar"><i></i></div>
      <div class="lbq-ask"></div>
      <div class="lbq-q"><div class="lbq-prompt"></div><div class="lbq-sentence" dir="auto"></div></div>
      <div class="lbq-options"></div>
      <div class="lbq-foot"><button type="button" class="ghost small lbq-hint" hidden></button><button type="button" class="ghost small lbq-hint lbq-idk" hidden></button><span class="lbq-verdict" hidden></span></div>
    </div>`);
    panel.querySelector(".lbq-move").innerHTML = icon(moveIcon(m), 16);
    const moveText = h(`<span class="lbq-move-text"></span>`);
    // (a boss's moves go unnamed, the owner: "The name of the moves shouldnt display when the boss does them";
    // the line above already says it attacks and the one below what a right answer does)
    moveText.textContent = moveText.title = boss ? "" : quiz.side === "foe" ? (RAID ? t("Dodge {0}: answer right for half the hit", m.name) : t("Dodge {0}: answer before your rival", m.name)) : m.name;
    panel.querySelector(".lbq-move").append(moveText);
    const fighterNow = viewNow()[attacker];
    const whoName = ($(`.lb-card.${attacker} .lb-who`)?.textContent || "").trim() || t("Your rival");
    panel.querySelector(".lbq-who").textContent = quiz.stone ? t(trickText().who) : attacker === "me" ? (quiz.version === "heavy" ? t("You attack: heavy") : t("You attack")) : t("{0} attacks: defend!", whoName);
    panel.querySelector(".lbq-why").textContent = quiz.stone ? t("Answer right to light it.") : attacker === "me" ? t("Answer right to hit.") : RAID ? t("Answer right to take half the damage.") : t("Answer right first to take half the damage.");
    const pic = panel.querySelector(".lbq-pic");
    if (RAID && attacker === "foe") { // the boss, from its own picture
      const drawIt = (tries) => {
        const own = RSTRIP && RSTRIP.stand(v), fr = RSTRIP ? null : bossFrame(fighterNow, performance.now());
        if (own) { const g = pic.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(own, 0, 0, own.width, own.width, 0, 0, FRAME, FRAME); }
        else if (fr) { const g = pic.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(fr.img, fr.sx, 0, fr.size, fr.size, 0, 0, FRAME, FRAME); }
        else if (tries) setTimeout(() => { if (pic.isConnected) drawIt(tries - 1); }, 250); // (not in yet)
      };
      drawIt(20);
    } else if (fighterNow && fighterNow.look) composeCreature(fighterNow.look, { eyes: "open", mouth: attacker === "me" ? "smile" : "open" }).then((frame) => {
      if (!frame || !pic.isConnected) return;
      const ctx = pic.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      if (attacker === "foe") { ctx.translate(FRAME, 0); ctx.scale(-1, 1); } // facing the player's side, as on the arena
      ctx.drawImage(frame, 0, 0);
      ctx.restore();
    });
    panel.querySelector(".lbq-ask").textContent = q.reverse ? t("Which of your words means this?") : t("What does this mean?");
    const prompt = panel.querySelector(".lbq-prompt");
    prompt.textContent = q.prompt;
    setLang(prompt, detectLanguage(q.prompt));
    if (STONE) panel.classList.toggle("asks-word", !!q.reverse); // (battle_stone: the meaning in the card's own letters, as on its front)
    panel.querySelector(".lbq-sentence").textContent = q.sentence || "";
    panel.querySelector(".lbq-sentence").title = q.sentence || ""; // (its place is two lines: the rare longer one in full)
    quizButtons = PLACES.map((place, i) => {
      const btn = h(`<button type="button" class="lbq-opt"><span class="lb-key"></span><span class="lbq-text" dir="auto"></span></button>`);
      const text = btn.querySelector(".lbq-text");
      text.textContent = q.options[i] ?? "";
      if (q.options[i]) setLang(text, detectLanguage(q.options[i]));
      if (q.options[i] === undefined) btn.disabled = true;
      // (only a tap that began on this answer: the tap that chose the move must not answer too, freshpress.js)
      const fresh = freshPress(btn);
      btn.addEventListener("click", (e) => { if (fresh(e)) choose(i); });
      panel.querySelector(".lbq-options").append(btn);
      return btn;
    });
    // The verdict's place is kept from the start, as tall as the longest thing this question may come to say: the
    // box sits on the bottom of a phone's screen (in the middle of a computer's), and a line growing under the
    // answers pushed them up (components/steady.js). The lines about the rival are the long ones: a size smaller.
    const foe = quiz.side === "foe";
    steady(panel.querySelector(".lbq-verdict"), [
      ...(foe ? [["ok", t("Dodged: half damage")], ["no", t("Too slow: full damage")], ["no", t("Wrong answer: full damage")],
        ["no", t("{0} answered quicker: full damage", rivalName()), "long"]]
        : [["ok", t("Right!")], ["no", t("Too slow: failed")], ["no", t("Wrong answer: failed")], ...(b.focus ? [["ok", t("That's the answer: no penalty")]] : []),
          ["no", t("{0} answered quicker: half damage", rivalName()), "long"]]),
      ...(NET ? [["ok", t("Right!")], ["no", t("Too slow")], ["no", t("Wrong answer")],
        ["no", t("{0} got it wrong: no damage", rivalName()), "long"]] : []),
      ...(quiz.stone ? [["ok", t(trickText().ok)], ["no", t("Too slow: try again in a moment")], ["no", t("Wrong answer: try again in a moment")]] : [])]);
    const hint = panel.querySelector(".lbq-hint");
    if (quiz.hinted && q.out) for (const i of q.out) { quizButtons[i].disabled = true; quizButtons[i].classList.add("out"); }
    else if (b.hints > 0) { // the hint cards picked up on the arena this battle
      hint.hidden = false;
      hint.innerHTML = `${icon("hint")} `;
      hint.append(t("Hint ({0})", b.hints));
      hint.addEventListener("click", useHint);
    }
    // An honest "I don't know" (prototype pve_focus, against the game): the answer is shown, the move doesn't go off, and
    // the chain of right answers is kept, so owning up is never worse than a guess (the owner, 2026-12-16: "rewards honesty")
    const idk = panel.querySelector(".lbq-idk");
    if (b.focus && quiz.side === "me" && !quiz.stone) {
      idk.hidden = false;
      idk.textContent = t("I don't know");
      const fresh = freshPress(idk);
      idk.addEventListener("click", (e) => { if (fresh(e) && b.quiz && quizShown && !paused()) settle(E.answer(b, IDK), IDK); });
    }
    if (CANCEL && quiz.side === "me") {
      const cancel = h(`<button type="button" class="card-cancel lbq-cancel"></button>`);
      cancel.textContent = t("Cancel");
      const fresh = freshPress(cancel);
      cancel.addEventListener("click", (e) => { if (fresh(e)) cancelQuestion(); });
      $(".lbq-cancel")?.remove();
      (DOCKED ? $(".lb-arena") : panel).append(cancel); // (docked: at the picture's foot, where Adventure's is)
    }
    if (STONE && DOCKED) { const m2 = h(`<span class="lbq-match"></span>`); m2.textContent = t(FORM.line); panel.querySelector(".lbq-move").append(m2); }
    if (DOCKED) { box.append(h(`<div class="rv-bg" aria-hidden="true"></div>`)); if (!STONE) el.classList.add("rp-on"); }
    box.append(panel);
    box.hidden = false; if (WALK) $(".lb-side").classList.add("asking"); // (what it covers is out of sight: by class, as a :has() rule made every change in the fight dear)
    if (STONE && DOCKED) { el.classList.add("rp-on"); stone.lay(); } // (the slab's place, before the words are fitted into it)
    holdHeight(panel.querySelector(".lbq-foot")); // (the Hint button leaves this row when it is used: the row keeps its height)
    // One layout for every question, on your turn and on the rival's (app.css): long text steps down a size in its
    // place instead of making the box taller; who attacks and the move's name each keep to one line.
    fitQuestion(prompt, quizButtons.map((btn) => btn.querySelector(".lbq-text")));
    for (const line of [panel.querySelector(".lbq-who"), moveText]) { line.title = line.textContent; fitSteps(line, () => line.scrollWidth > line.clientWidth + 1); }
    paintKeys();
    paintQuizTimer();
  }
  // The question's time bar, its colour and its seconds are written only when they change: writing all three every
  // frame made the browser restyle the question box 60 times a second (the performance pass, 2026-12-04). The bar's
  // own width still changes each frame, laying out only the bar (app.css .lbq-bar: contain).
  const quizBar = { el: null, width: "", cls: null, left: "" };
  function setQuizBar(bar, share) {
    if (quizBar.el !== bar) Object.assign(quizBar, { el: bar, width: "", cls: null, left: "" });
    const width = `${Math.min(1, Math.max(0, share)) * 100}%`;
    if (width !== quizBar.width) { quizBar.width = width; bar.style.width = width; }
  }
  function paintQuizTimer() {
    const quiz = b.quiz;
    if (!quiz || !quizShown) return;
    const share = Math.max(0, quiz.timeLeft / quiz.total);
    const bar = $(".lbq-bar i");
    setQuizBar(bar, share);
    const cls = share < 0.2 ? "late" : share < 0.4 ? "soon" : "";
    if (quizBar.cls !== cls) { quizBar.cls = cls; bar.className = cls; }
    const left = `${Math.ceil(quiz.timeLeft)}`;
    if (quizBar.left !== left) { quizBar.left = left; $(".lbq-left").textContent = left; }
  }
  /** (prototype cancel_card, against the computer) My own attack's question put away unanswered: the attack doesn't go
   * off and isn't used up, nothing is marked, and the battle goes on; the next attack brings the same question back
   * (livebattle.js quizCancel). Returns whether there was one to cancel. */
  function cancelQuestion() {
    if (!CANCEL || !b.quiz || !quizShown || paused() || !quizCancel(b).length) return false;
    quizShown = null;
    quizButtons = [];
    shutQuiz();
    $(".lb-quiz").innerHTML = "";
    sfx("tick");
    return true;
  }
  function useHint() {
    if (!spendHint(b)) return;
    $(".lbq-hint").hidden = true;
    const q = b.quiz.q;
    const wrong = quizButtons.map((_, i) => i).filter((i) => i !== q.answer && !quizButtons[i].disabled).sort(() => Math.random() - 0.5).slice(0, 2);
    q.out = wrong; // (kept with the question: cancelled and back again, they are still out)
    for (const i of wrong) { quizButtons[i].disabled = true; quizButtons[i].classList.add("out"); }
  }
  function choose(i) {
    if (!b.quiz || !quizShown || quizButtons[i]?.disabled || paused()) return; // (not under the pause or leave box: the question is hidden there)
    settle(E.answer(b, i), i);
  }
  /** The question is over (answered, or out of time): show how it went, then carry on. */
  /** Who the rival is, for "... answered quicker": its owner's name in a friend, gym or rental battle, else the creature. */
  function rivalName() {
    if (ADV) { const f = team("foe")[0]; return (f && f.name) || t("the foe"); }
    if (RAID) return bossName() || t("The boss");
    if (setup.rival && setup.rival.name) return setup.rival.name;
    const f = team("foe")[v.index.foe];
    return (f && f.name) || whose("foe");
  }
  function settle(events, choice) {
    const q = quizShown.q;
    const dodging = quizShown.side === "foe";
    const stone = !!quizShown.stone;
    quizShown = null;
    const ans = (events || []).find((e) => e.kind === "answer");
    const missed = !!(ans && ans.missed); // (ranked) the person attacking got theirs wrong: nothing to dodge, nothing marked
    const rival = !!(ans && ans.rival) || missed; // the rival answered first: the right answer is shown and said, nothing is marked
    const plain = !!(ans && (ans.plain || ans.waiting)); // (ranked) only how my own answer went: the race is settled elsewhere
    const idk = choice === IDK; // (prototype pve_focus: "I don't know")
    const correct = choice !== null && choice === q.answer;
    if (choice !== null || rival) sayAnswer(q, choice !== null && !correct); // (my own pick was wrong: prototype miss_sentence says the right word's sentence)
    for (const btn of quizButtons) btn.disabled = true;
    quizButtons[q.answer]?.classList.add("right");
    if (choice !== null && !correct && !idk) quizButtons[choice]?.classList.add("wrong");
    $(".lbq-idk")?.setAttribute("hidden", "");
    const verdict = $(".lbq-verdict");
    verdict.hidden = false;
    verdict.className = `lbq-verdict${idk ? "" : correct ? " ok" : " no"}${rival ? " long" : ""}`; // (the lines about the rival: a size smaller)
    verdict.textContent = idk ? t("That's the answer: no penalty") : stone ? (correct ? t(trickText().ok) : choice === null ? t("Too slow: try again in a moment") : t("Wrong answer: try again in a moment"))
      : missed ? t("{0} got it wrong: no damage", rivalName())
      : plain && !rival ? (correct ? t("Right!") : choice === null ? t("Too slow") : t("Wrong answer"))
      : rival ? (dodging ? t("{0} answered quicker: full damage", rivalName()) : t("{0} answered quicker: half damage", rivalName()))
      : dodging ? (correct ? t("Dodged: half damage") : choice === null ? t("Too slow: full damage") : t("Wrong answer: full damage"))
        : correct ? t("Right!") : choice === null ? t("Too slow: failed") : t("Wrong answer: failed");
    if (!correct) setQuizBar($(".lbq-bar i"), 0);
    if (!idk) sfx(correct ? "common" : "surprise");
    if (rival) { holdUntil = performance.now() + 900; pending = events; setTimeout(() => { if (!closed && !b.quiz) shutQuiz(); }, 900); return; }
    const r = answerQuestion(game, q.uid, correct);
    if (isChallengeWord(q.uid)) delete game.review[q.uid]; // a challenge's word the player doesn't have: answered, not kept
    if (r.graduated) { graduated++; if (ADV && NET.wellKnown) NET.wellKnown(graduated); toast(t("That word is now well known: +{0} XP", WELL_KNOWN_XP)).prepend(h(icon("star")), " "); }
    if (r.retentionBonus) toast(t("Accurate all week: +60 XP and 5 coins")).prepend(h(icon("goal")), " ");
    holdUntil = performance.now() + (correct ? 450 : 1300);
    pending = events;
    setTimeout(() => { if (!closed && !b.quiz) shutQuiz(); }, correct ? 450 : 1300);
  }
  let pending = null; // what happened as the question closed, shown once the world carries on
  let graduated = (ADV && NET.wellKnown && NET.wellKnown()) || 0; // (prototype adv_resume: those of before it was left)

  // ----- events: what the engine says happened, shown -----
  const floats = []; // {el, x, y, until}: words over the arena, kept on their spot in the world as the camera moves
  function float(text, x, y, cls, stay = false) {
    const span = h(`<span class="lb-float ${cls}"></span>`);
    span.textContent = text;
    if (stay && calm()) span.style.animation = "none"; // (less movement: it stands still for its 1.3 s; run in no time, the rise would end it unseen)
    $(".lb-floats").append(span);
    floats.push({ el: span, x, y, until: performance.now() + 1300 });
    placeFloats();
  }
  function placeFloats() {
    const now = performance.now(), box = SHOWS && SHOWS.on() ? SHOWS.box() : null; // (the small card over your creature: no word lies on it)
    const per = box && floats.length ? viewport.w / ($(".lb-floats").clientWidth || viewport.w) : 1;
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      if (now > f.until) { f.el.remove(); floats.splice(i, 1); continue; }
      if (box) {
        f.size ||= { w: f.el.offsetWidth, h: f.el.offsetHeight };
        f.off = wordSpot(f.x, f.y, f.size.w * per, f.size.h * per, box, { x: drawn.x, w: viewport.w }, f.off);
      }
      f.el.style.left = `${((f.x + (f.off ? f.off.dx : 0) - drawn.x) / viewport.w) * 100}%`;
      f.el.style.top = `${((f.y + (f.off ? f.off.dy : 0) - drawn.y) / viewport.h) * 100}%`;
    }
  }
  let bannerTimer = 0;
  let bannerHeld = null; // a banner that came while the fog was up: shown when it has gone (paintFog), so it never covers a patch
  /** This raid's mood (raid_variants): a tag in its colour beside the boss's name, and its line once, as it starts. */
  let moodShown = null;
  function showMood(id) {
    moodShown = id;
    el.querySelector(".rd-mood")?.remove();
    const m = id && MOODS[id];
    if (!m) return;
    const tag = h(`<span class="pill rd-mood"></span>`);
    tag.textContent = t(m.name);
    tag.title = t(m.line, bossName() || t("The boss"));
    tag.style.borderColor = m.colour;
    if (!STONE) tag.style.color = m.colour;
    (lineEl ? lineEl.firstElementChild : $(".lb-card.foe .lb-name")).append(tag);
    setTimeout(() => { if (!closed) banner(t(m.line, bossName() || t("The boss")), 3600, { stay: true }); }, 1000); // (after "Go!")
  }
  function banner(text, ms = 1400, { stay = false } = {}) {
    if (RAID && v.meaning) { bannerHeld = [text, ms]; return; }
    if (says && ms > 900) { says.show(text, Math.max(ms, 1800)); return; } // ("Go!" stays the big word it is)
    const el2 = $(".lb-banner");
    el2.textContent = text;
    el2.hidden = false;
    el2.style.animationDuration = stay ? `${ms}ms` : ""; // (`stay`: shown the whole time, a line long enough to need reading)
    el2.classList.remove("go");
    void el2.offsetWidth;
    el2.classList.add("go");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { el2.hidden = true; }, ms);
  }
  const whose = (side) => (side === "me" ? t("Your creature") : setup.mode === "wild" ? t("The wild creature") : setup.mode === "gym" ? t("The champion's creature") : t("Your rival's creature"));
  function show(events) {
    for (const ev of events || []) {
      const x = ev.x ?? 0, y = ev.y ?? 0;
      if (ev.kind === "foe-down" && ev.guardian) winFlare(); // (Adventure: a boss is down)
      if (MD) MD.on(ev);
      DRAWN.on(ev);
      switch (ev.kind) {
        case "step": play("dust", null, x - (v[ev.side]?.face || 1) * 4, y, { flip: (v[ev.side]?.face || 1) < 0 }); break;
        case "attack": sfx("common"); break;
        case "limb": if (ev.dmg) numbers.push({ text: `-${ev.dmg}`, x, y: y - 74, t: 0, color: "#fbff86" }); break; // (El Testigo: what a word read to it took, at the moment it strikes)
        case "card-open": if (cards) cards.open(); break; // (Adventure's own: adventure-ui.js)
        case "pickup": float(t("Hint card!"), x, y - 30, "strong"); play("power", null, x, y); sfx("lucky"); break;
        case "meaning": sfx("surprise"); break; // (no banner: it covered the patches; the box at the top says what to do)
        case "meaning-done": { // (only my own reach the screen: raidlive.js forMe)
          const uid = ev.uid || (fogSeen && fogSeen.uid);
          if (uid) answerQuestion(game, uid, !!ev.correct);
          float(ev.correct ? t("Right meaning: the fog passes you by") : t("Wrong patch"), x, y - 60, ev.correct ? "strong" : "weak");
          sfx(ev.correct ? "common" : "surprise");
        } break;
        case "shield": banner(t(trickText(ev.trick).start, bossName() || t("the boss")), 2200); sfx("surprise"); break;
        case "stone-lit": play("power", null, x, y - 10); float(t(trickText(ev.trick).lit, ev.n, ev.need), x, y - 30, "strong"); sfx("lucky"); break;
        case "copy-fake": play("power", null, x, y - 30); float(t(trickText(ev.trick).lit), x, y - 60, "weak"); break; // (raid_variants: a shadow, not the Si'lat)
        case "stone-out": float(t(trickText(ev.trick).out || ""), x, y - 30, "weak"); break; // (a lantern or a half runs out)
        case "bottle-fail": banner(t(trickText(ev.trick).fail || ""), 1800); shake = 0.2; break; // (the Marid's bottle: too slow)
        case "stone-flicker": break;
        case "shield-break": banner(t("The shield breaks: {0} is stunned!", bossName() || t("the boss")), 2200); play("power", null, x, y - 40); sfx("lucky"); shake = 0.2; break;
        case "hit": {
          if (ev.shielded) { play("guard", null, x, y - BODY_UP, { range: [4, 5] }); float(t(trickText().guard), x, y - 60, "weak"); break; }
          if (SEALS && SHOWS && ev.target !== "me") SHOWS.hit(x, y - BODY_UP);
          const own = !isBossMove(ev.move) ? null : RFX ? ownArt(ev.move, "hit") : bossArt(ev.move, "hit"); // a boss move's own hit (decision 84 A)
          const foeHit = !own && ev.target === "me" ? foeArt(ev.move, "hit") : null; // an Adventure foe's own hit (advfoefx.js)
          if (own) effects.push({ ...own, kind: "bosshit", x, y: y - BODY_UP, t: 0 });
          else if (foeHit) effects.push({ ...foeHit, kind: "foehit", x, y: y - BODY_UP, t: 0 });
          else play("impact", RFX && ev.target === "me" && isBossMove(ev.move) ? raidElement() : (OWN_FX && ADV && ev.target === "me" && lookNameOf(ev.move)) || ev.element, x, y - BODY_UP);
          numbers.push({ text: `-${ev.dmg}`, x, y: y - 44, t: 0, color: ev.mult > 1 ? "#ffd54a" : ev.mult < 1 ? "#a9b8d6" : "#ffffff" });
          if (ev.guarded && DOMES) DOMES.struck(ev.target, v[ev.target === "me" ? "foe" : "me"].x > x, performance.now());
          else if (ev.guarded) play("guard", null, x, y - BODY_UP, { range: [4, 5] }); // the bubble breaks
          if (ev.half) float(ev.target === "me" ? t("Dodged: half damage") : t("Half damage"), x, y - 72, "weak");
          if (ev.mult > 1) float(t("Strong hit!"), x, y - 58, "strong");
          else if (ev.mult < 1 && !(ADV && ev.target === "foe" && brokenOpen(v))) float(t("Weak hit"), x, y - 58, "weak");
          if (WORDS && MAGIC && ev.strong && ev.target === "foe") { const e = ev.element || "plain"; play("burst", e, x, y); ring(e, x, y, 46, 0.4); shake = Math.max(shake, 0.2); if (!calm()) { holdS = Math.max(holdS, 0.07); for (let j = 0; j < 4; j++) play("dust", null, x + Math.cos((j * Math.PI) / 2) * 18, y + Math.sin((j * Math.PI) / 2) * 9); } } // (a strong one, paid with a flashcard, looks it)
          if (ev.target === "me") shake = 0.18;
          else if (!ADV) shake = 0.1; // (Adventure: a hit of mine every second or so, at foe after foe, kept the whole screen trembling)
          sfx(ev.mult > 1 ? "lucky" : "common");
          break;
        }
        // (Adventure's chain effects, prototype adv_combos; advcombo.js)
        case "chain": {
          if (JOINS) JOINS.met(ev, { x: v.me.x, y: v.me.y - headTop(team("me")[v.index.me], v.index.me) * BODY() });
          const el4 = { blaze: "ember", shock: "spark", steam: "tide" }[ev.chain] || (COATS[ev.coat] ? COATS[ev.coat].element : "plain");
          if (ev.chain !== "splash") { play("burst", el4, x, y); shake = Math.max(shake, 0.12); }
          ring(el4, x, y, ev.r, 0.35);
          if (!ev.more) float(t(CHAINS[ev.chain].name) + (ev.chain === "splash" ? "" : "!"), x, y - 66, ev.chain === "splash" ? "" : "strong");
          sfx(ev.chain === "splash" ? "tick" : "lucky");
          break;
        }
        case "up-pull": addWaves("plain", x, y, ev.r, { dur: 0.3 }); break; // (the Fish hook, prototype adv_move_ups)
        case "chain-arc": play("strike", "spark", x, y, { range: [2, 5] }); play("impact", "spark", x, y - BODY_UP); break;
        // (Adventure's finishing moves, prototype adv_finishers; advcombat.js)
        case "foe-worn": { // (stunned: a hold, a crash, white, down it goes: advstun.js)
          const big = ev.guardian || (foeById(ev.foe) || {}).size > 60;
          float(t("Stunned!"), x, y - 74, "strong", true); sfx("break_stone"); sfx("lucky");
          for (let j = 0; j < (big ? 6 : 1); j++) play("dust", null, x + (big ? Math.cos(j * 1.05) * 34 : 0), y + (big ? Math.sin(j * 1.05) * 12 : 0));
          if (!calm()) { holdS = Math.max(holdS, big ? STUN.hold : 0.05); shake = Math.max(shake, big ? 0.35 : 0.12); } // (no ring: that would look like an attack)
          break;
        }
        case "foe-weak": trick.bounce(ev, { x, y, float, play, sfx, shake: (k) => { if (!calm()) shake = Math.max(shake, k); } }); break; // (a boss struck without its trick: bosstrick-ui.js)
        case "foe-up": { const big = ev.guardian || (foeById(ev.foe) || {}).size > 60; if (!big) break; sfx("roar"); play("dust", null, x - 20, y); play("dust", null, x + 20, y); if (!calm()) shake = Math.max(shake, 0.25); break; } // (it shakes itself and roars)
        case "trick-hit": trickHit(ev, { el, x, y, numbers, play, sfx, calm: calm(), hold: (s, k) => { holdS = Math.max(holdS, s); shake = Math.max(shake, k); } }); break;
        case "crew-hit": case "crew-bread": case "crew-stops": case "dazzled": case "dazzle-miss": crewFx(ev, x, y, { numbers, play, sfx, float, face: (file) => art.get(file) }); break; // (what a Muffle walking with you does)
        case "glance": glance(ev, { x, y, numbers, play, sfx, float }); break;
        case "foe-breath": float(t("It got its breath back"), x, y - 50, "weak"); play("dust", null, x, y); break;
        case "place-roof": shake = Math.max(shake, 0.5); break; // (prototype ice_stairs: the wall breaks open over the staircase)
        case "place-cool": shake = Math.max(shake, 0.6); break; // (prototype lava_stairs)
        case "place-thud": shake = Math.max(shake, ev.last ? 0.3 : 0.12); break;
        case "finish-blow": play("impact", elementOf(moveById(ev.move) || {}, b.mine[v.index.me]) || "plain", x, y - BODY_UP); play("dust", null, x, y); shake = Math.max(shake, 0.12); sfx("common"); break;
        case "finish-wind": { // (it gathers itself: the held attack's own glow, and its element drawn in to it)
          if (calm()) break;
          wind = { at: v.time, s: ev.s };
          addWaves(elementOf(moveById(ev.move) || {}, b.mine[v.index.me]) || "plain", x, y - 14, 6, { from: ev.guardian ? 44 : 32, dur: ev.s });
          break;
        }
        case "finish": { // (each foe of a group a little bigger than the last; a guardian's fall the biggest)
          const el3 = elementOf(moveById(ev.move) || {}, b.mine[v.index.me]) || "plain", big = blowSize(ev), fall = ev.guardian && !ev.more;
          if (ADVDRAW && ADVDRAW.finish) ADVDRAW.finish.hit(ev, el3, blowT);
          if (!calm()) {
            holdS = Math.max(holdS, fall ? 0.14 : ev.k ? 0.03 : 0.08);
            kick = { t: 0, x: (ev.dir ? ev.dir.x : 1) * 5 * big, y: (ev.dir ? ev.dir.y : 0) * 5 * big + 2 };
            const n0 = effects.length, w0 = waves.length;
            play("burst", el3, x, y);
            if (ev.last) { play("strike", el3, x, y, { range: [2, 5] }); ring(el3, x, y, 34 * big, 0.3); } // (one ring for a group, round the last of them: theirs would hide one another)
            for (const e of [...effects.slice(n0), ...waves.slice(w0)]) e.t = -0.04; // (after the hold: what it shows is the foe, struck white)
            for (let j = 0; j < 4; j++) play("dust", null, x + Math.cos((j * Math.PI) / 2) * 16, y + Math.sin((j * Math.PI) / 2) * 8);
            if (fall) for (const [dx, dy, wait] of [[-26, -30, 0.1], [24, -44, 0.2], [0, -20, 0.32]]) { play("burst", el3, x + dx, y + dy); const e = effects[effects.length - 1]; if (e) e.t = -wait; }
            if (fall) ring(el3, x, y, 130, 0.5);
            shake = Math.max(shake, 0.2 + 0.08 * big);
          }
          if (ev.last) float(ev.more ? t("It staggers!") : ev.k > 0 ? t("Finished {0} at once!", ev.k + 1) : t("Finished!"), x, y - 62, "strong", true);
          sfx("break_stone"); // (low, a crunch and a thud: nothing like an ordinary hit's)
          if (fall) sfx("jackpot"); else if (ev.last && ev.k > 0) sfx("lucky");
          break;
        }
        case "failed": play("miss", null, x, y - BODY_UP); if (!CARDS) float(t("Failed"), x, y - 66, "failed"); if (ev.side === "me") sfx("surprise"); break;
        case "miss":
          if (ev.why === "range") break;
          play("miss", null, x, y - 8);
          if (ev.why === "dodged") float(ev.side === "foe" ? t("Dodged!") : t("Missed"), x, y - 50, "missed");
          break;
        case "charge": sfx("lucky"); break;
        // the more kinds of attack ("move_variety")
        case "slash": play("slash", ev.element, x, y, { dir: ev.dir }); shake = Math.max(shake, 0.1); sfx("lucky"); break;
        case "slam": play("impact", ev.element, x, y - BODY_UP); ring(ev.element, x, y, 28, 0.25); play("dust", null, x, y); shake = Math.max(shake, 0.2); break;
        case "grab": float(t("Grabbed!"), x, y - 58, "strong"); play("dust", null, x, y); sfx("common"); break;
        case "land": play("dust", null, x, y); play("impact", ev.element, x, y - 8); shake = Math.max(shake, 0.12); break;
        case "skydive": play("dust", null, x, y); sfx("lucky"); break;
        case "hop": play("dust", null, x, y); sfx("lucky"); break; // (a sky orb: straight up)
        case "push": play("dust", null, x, y); play("dust", null, x - (ev.dir ? ev.dir.x : 0) * 10, y - (ev.dir ? ev.dir.y : 0) * 6); shake = Math.max(shake, 0.12); break; // (a cone's wave pushed it back)
        case "burrow": play("burrow", null, x, y); sfx("common"); break;
        case "crash": play("strike", ev.element, x, y, { range: [2, 5] }); ring(ev.element, x, y, ev.r || 30); play("dust", null, x, y); shake = Math.max(shake, 0.22); break;
        case "erupt":
          play("burst", ev.element, x, y);
          ring(ev.element, x, y, ev.r || 30);
          for (let j = 0; j < 4; j++) play("burrow", null, x + Math.cos(j * Math.PI / 2) * 12, y + Math.sin(j * Math.PI / 2) * 9);
          shake = Math.max(shake, 0.18);
          break;
        case "blast": play("burst", ev.element, x, y); ring(ev.element, x, y, ev.r || 30, 0.25); shake = Math.max(shake, 0.12); break;
        case "aim": // the right answer: now point it (the world still waits)
          banner(device === "touch" ? t("Tap where to fire") : device === "pad" ? t("Aim with the right stick, then press a button")
            : t("Click where to fire"), AIM_S * 1000);
          break;
        case "refused": refused(ev); break;
        case "heal": play("heal", null, x, y); numbers.push({ text: `+${ev.amount}`, x, y: y - 46, t: 0, color: "#7dffb0" }); break;
        case "guard": if (!DOMES) play("guard", null, x, y - BODY_UP, { range: [0, 1] }); break; // it forms; it holds while the guard lasts
        case "boost": play("power", null, x, y); break;
        case "interrupt": play("interrupt", null, x, y - BODY_UP); float(t("Cut short!"), x, y - 58, "strong"); break;
        case "terrain-change":
          for (const tile of ev.tiles || []) play("terrain", null, tile.c * TILE + 8, tile.r * TILE + 8);
          setTimeout(() => { groundDirty = true; miniBase = null; }, 240); // the new ground shows on the effect's flash (its 4th frame)
          if (TERRAIN[ev.terrain]) banner(t("{0}: {1}", whose(ev.side), TERRAIN[ev.terrain].name), 1200);
          break;
        case "terrain-tick": numbers.push({ text: ev.heal ? `+${ev.heal}` : `-${ev.dmg}`, x, y: y - 46, t: 0, color: ev.heal ? "#7dffb0" : "#ff9a6a" }); break;
        case "trap": // the dungeon's spikes or a swinging axe
          play("impact", null, x, y - (ev.trap === "spikes" ? 6 : BODY_UP));
          numbers.push({ text: `-${ev.dmg}`, x, y: y - 44, t: 0, color: "#ff9a6a" });
          shake = ev.side === "me" ? 0.16 : 0.08;
          sfx("common");
          break;
        case "wall-open": // a cracked wall broken open: rubble where it stood, and the room behind it shows
          for (const tile of ev.tiles || []) {
            play("dust", null, tile.c * TILE + 8, tile.r * TILE + 12);
            play("impact", "stone", tile.c * TILE + 8, tile.r * TILE + 6);
            (map.decals ||= []).push({ id: "rubble", v: (tile.c + tile.r) % 4, x: tile.c * TILE, y: tile.r * TILE, flip: tile.c % 2 === 1 });
          }
          groundDirty = true;
          miniBase = null;
          target = null;
          shake = 0.2;
          banner(t("A hidden room!"), 1400);
          sfx("lucky");
          break;
        case "prop-break": { // (prototype "breakable_props") an attack broke a rock, a tree, a crate: it bursts, its bits stay
          const info = PROPS[ev.prop], hgt = info ? info.size[1] : 16, fam = ev.family || "stone";
          const p = { id: ev.prop, x: (ev.c + ev.w / 2) * TILE, y: (ev.r + 1) * TILE, w: ev.w, flip: !!ev.flip, family: fam, strip: arena.breakStrip(ev.prop) || `break_${fam}`, h: hgt, at: performance.now(),
            cell: propCell({ id: ev.prop, x: ev.c, y: ev.r }, 0, true), seed: (ev.c * 7919 + ev.r * 104729) >>> 0 };
          breaking.push(p);
          play("dust", null, p.x - 5, p.y);
          play("dust", null, p.x + 5, p.y, { flip: true });
          play("impact", BREAK_EL[fam], p.x, p.y - Math.min(20, hgt / 2));
          const bits = BREAK_BITS[fam];
          if (bits && arena.DECALS && arena.DECALS[bits]) {
            map.decals = [...(map.decals || []), ...Array.from({ length: ev.w }, (_, k) => ({ id: bits, v: (ev.c + k + ev.r) % 4, x: (ev.c + k) * TILE, y: ev.r * TILE, flip: (ev.c + k) % 2 === 1 }))];
            groundDirty = true;
          }
          miniBase = null;
          shake = Math.max(shake, ev.w > 1 ? 0.1 : 0.05);
          sfx(`break_${fam}`);
          break;
        }
        case "faint": if (ev.side === "foe") winFlare(); play("faint", null, x, y); banner(t("{0} is out!", whose(ev.side))); sfx("surprise"); break;
        case "swap": {
          const f = team(ev.side)[ev.index];
          warmUp(ev.side, ev.index);
          banner(f && f.name ? t("{0} steps in!", f.name) : t("{0} steps in!", whose(ev.side)));
          if (ev.side === "me") { v = viewNow(); buildMoves(); }
          break;
        }
        case "end": setTimeout(end, FORG && ev.won ? 3000 : 900); break; // (raid_boss_art: his fog rolls away first)
        // a raid (raidlive.js): the boss's own moves, its zones landing, players leaving, out, or back
        case "boss-hop": play("power", null, ev.x0, ev.y0 - 30); play("power", null, x, y - 30); sfx("surprise"); break; // (a Restless boss: raid_variants)
        case "boss-move": sfx("surprise"); break; // (no banner: the boss's moves go unnamed; its red marks are the warning)
        case "zone": { // where a boss move lands: its own art once drawn; a pattern's flash is its landing (drawZones)
          if (RFX) { shake = Math.max(shake, 0.14); break; } // (the attack's own landing: raidfx.js)
          if (GW && (takesMove(ev.move) && !(OWN_FX && attackRow(ev.move)) || (FORG && ownsZone(ev)))) { shake = Math.max(shake, 0.12); break; } // (its landing: groundwarn.js; or the Forgetting's own)
          if (OWN_FX && ADV) { landOwn(ev); shake = Math.max(shake, 0.12); break; }
          const m = bossMove(ev.move) || {}, land = bossArt(ev.move, "land");
          const foeLand = land ? null : foeArt(ev.move, "land"); // an Adventure foe's own burst, spread over its shape (advfoefx.js)
          if (land) effects.push({ ...land, kind: "bossland", x, y, t: 0 });
          else if (foeLand) { const z = (v.zones || []).find((o) => o.id === ev.id) || { kind: "circle", x, y, r: 0 }; for (const sp of fxSpots(z)) effects.push({ ...foeLand, kind: "foeland", x: sp.x, y: sp.y, t: -sp.delay }); }
          else if (!m.pattern && !drawsOwn(ev.move)) play("burst", m.element || "dusk", x, y); // (a foe built from parts draws its own, advboss-draw.js)
          shake = Math.max(shake, m.pattern ? 0.16 : 0.12);
          break;
        }
        case "down": if (ev.player === (v.raid && (v.raid.players.find((p) => p.me) || {}).id)) banner(t("Your team is out. Cheer the others on!"), 2200); break;
        case "left": case "back": {
          const who = (v.raid && v.raid.players.find((p) => p.id === ev.player)) || null;
          if (who && who.username) banner(ev.kind === "left" ? t("{0} left the raid", who.username) : t("{0} is back", who.username), 1600);
          break;
        }
        default: break;
      }
    }
  }

  // ----- controls -----
  const held = new Set();  // steering keys down
  let pointer = null;      // {id, cx, cy} while a mouse button or a finger is down on the arena (cx, cy: where, on screen)
  const toWorld = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: drawn.x + ((e.clientX - r.left) / r.width) * viewport.w, y: drawn.y + ((e.clientY - r.top) / r.height) * viewport.h };
  };
  const clampWorld = (p) => ({ x: Math.max(4, Math.min(W - 4, p.x)), y: Math.max(4, Math.min(H - 2, p.y)) });
  const openedAt = performance.now(); // a tap in the first moment is the end of the one that opened the battle: the creature stands still
  // Aiming (prototype "battle_aim"): `aimPointer` is a finger (or the mouse button) pointing the aim; `mouseAim` where
  // the mouse is over the arena; `stickAim` the right stick's last direction and tilt. In the aim moment after a right
  // answer, a press on the arena points the move and letting go fires it.
  let aimPointer = null;   // {id, cx, cy}
  let mouseAim = null;     // {cx, cy}
  let stickAim = null;     // {x, y, tilt}
  let btnAim = null;       // {id, x0, y0, cx, cy, moved}: a move's button pressed in the aim moment and dragged (Manual aim)
  let btnAimEnded = 0;     // when the last one let go (its click is not another press)
  // The player's Auto aim / Manual aim switch (prototype "adventure"; the owner, 2026-12-12: "a button to toggle auto aim
  // and manual aim", in Adventure, battles and raids alike; rules.js aimStyle, synced). Auto: no aim moment, the moves go
  // at the foe at once, nothing steers them. Manual: the aim moment (up to AIM_WAIT_MAX where the world keeps moving),
  // a finger, the mouse or the right stick points them, and a move's button dragged in the aim moment aims it. Without
  // the prototype the battle aims as before (the battle_aim way) and no switch shows.
  const aimsByHand = () => AIMING && manualAim;
  /** Tell the battle what the switch says: an aim moment or none, and how long (not a ranked battle's: both devices
   * keep theirs as made; in a raid it reaches the host's own battle, and the others' once partylive passes it on). */
  function applyAim() {
    const tog = $(".lb-aimtog");
    if (tog) {
      tog.hidden = !AIM_SWITCH;
      tog.innerHTML = `${lineIcon(manualAim ? "target" : "bolt", 16)}<span></span>`;
      tog.querySelector("span").textContent = STONE ? t("Auto") : manualAim ? t("Manual aim") : t("Auto aim");
      if (STONE) { tog.setAttribute("aria-label", manualAim ? t("Manual aim") : t("Auto aim")); stone.aim(!manualAim); requestAnimationFrame(fitAim); }
      tog.setAttribute("aria-pressed", manualAim ? "true" : "false");
      tog.title = manualAim ? t("You aim each attack. Tap to let the game aim for you.") : t("Your attacks go at the foe by themselves. Tap to aim them yourself.");
    }
    if (!AIM_SWITCH) return;
    paintKeys();
    canvas.style.cursor = manualAim ? "crosshair" : "";
    if (!manualAim) { stickAim = null; mouseAim = null; aimPointer = null; btnAim = null; }
    if (NET && !ADV && !RAID) { if (!manualAim) E.input(b, { aim: null }); return; }
    E.input(b, { aimMoment: manualAim, aimWait: manualAim ? AIM_WAIT_MAX : AIM_S });
    if (!manualAim) E.input(b, { aim: null });
  }
  function toggleAim() {
    manualAim = !manualAim;
    setAimStyle(game, manualAim ? "manual" : "auto");
    saveGame();
    applyAim();
    sfx("tick");
  }
  function shoot() {
    if (!b.aiming) return;
    const events = E.fire(b);
    stickAim = null;
    aimPointer = null;
    show(events);
  }
  /** The foe under a tap (prototype adventure_target, the engine's `target`: the Adventure view says): the nearest whose
   * body the tap is on, with a finger's slack. Its id, or null. */
  function foeAt(p) {
    const adv = ADV && v && v.adv;
    if (!adv || !adv.target || aimsByHand()) return null; // (auto aim only: by hand, the aim is the player's own)
    let best = null, bd = Infinity;
    for (const f of adv.foes || []) {
      if (f.leaving || f.hidden) continue;
      const size = f.size || 32, r = Math.max(26, size * 0.55);
      const d = Math.hypot(p.x - f.x, p.y - (f.y - size * 0.45));
      if (d < r && d < bd) { bd = d; best = f.id; }
    }
    return best;
  }
  /** A thing to use under a tap (a stone to read, a chest): it goes before the foe whose arm lies over it. The spot at its foot, or null. */
  function thingAt(p) {
    let best = null, bd = Infinity;
    for (const q of (v && v.adv && v.adv.things) || []) {
      if (q.secret || q.hidden || q.open || q.gone || q.heard || Math.abs(p.x - q.x) > 28 || p.y > q.y + 12 || p.y < q.y - 40) continue;
      const d = Math.hypot(p.x - q.x, p.y - (q.y - 14));
      if (d < bd) { bd = d; best = { x: q.x, y: q.y + 10 }; }
    }
    return best;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (AIMING && b.aiming && !paused()) { // the aim moment: point it; letting go fires
      if (e.pointerType === "mouse" && e.button !== 0) return;
      aimPointer = { id: e.pointerId, cx: e.clientX, cy: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* it still fires on pointerup */ }
      e.preventDefault();
      return;
    }
    if (b.over || (b.quiz && !WALK) || paused() || performance.now() - openedAt < 500) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    setDevice(e.pointerType === "touch" || e.pointerType === "pen" ? "touch" : device === "pad" ? "keys" : device);
    if (aimsByHand() && e.pointerType === "mouse") { // the mouse aims, the keys walk: a click only breaks open a cracked wall
      const p = clampWorld(toWorld(e));
      if (crackAt(b, p.x, p.y)) { target = p; E.input(b, { open: p }); }
      e.preventDefault();
      return;
    }
    if (aimsByHand() && pointer && pointer.id !== e.pointerId) { // a second finger: it aims while the first walks
      aimPointer = { id: e.pointerId, cx: e.clientX, cy: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch { /* the aim still ends on pointerup */ }
      e.preventDefault();
      return;
    }
    pointer = { id: e.pointerId, cx: e.clientX, cy: e.clientY, sx: e.clientX, sy: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the drag still ends on pointerup */ }
    if (walkTip) walkTip.walked(false);
    target = clampWorld(toWorld(e));
    const tapped = crackAt(b, target.x, target.y) ? null : foeAt(target), thing = tapped != null ? thingAt(target) : null;
    if (thing) { target = thing; pointer.focus = true; } // (its foot, not the spot under a resting finger; a real drag walks on)
    if (crackAt(b, target.x, target.y)) { pointer.crack = true; E.input(b, { open: target }); } // a cracked wall: go and break it open
    else if (tapped != null && !thing) { pointer.focus = true; target = null; E.input(b, { goTo: clampWorld(toWorld(e)), focus: tapped }); } // a foe: aim at it (the engine walks over)
    else E.input(b, { goTo: target });
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (aimPointer && aimPointer.id === e.pointerId) { aimPointer.cx = e.clientX; aimPointer.cy = e.clientY; return; }
    if (aimsByHand() && e.pointerType === "mouse") { mouseAim = { cx: e.clientX, cy: e.clientY }; if (device === "touch") setDevice("keys"); }
    if (!pointer && e.pointerType === "mouse" && secrets.length) { const p0 = toWorld(e); canvas.style.cursor = crackAt(b, p0.x, p0.y) ? "pointer" : ""; }
    if (!pointer || pointer.id !== e.pointerId || (b.quiz && !WALK) || pointer.crack) return;
    if (pointer.focus) { if (Math.hypot(e.clientX - pointer.sx, e.clientY - pointer.sy) < 24) return; pointer.focus = false; } // (a tapped foe: only a real drag walks off)
    pointer.cx = e.clientX;
    pointer.cy = e.clientY;
    const to = clampWorld(toWorld(e));
    if (target && Math.hypot(to.x - target.x, to.y - target.y) < 4) return; // a finger's small wobble: the same place
    target = to;
    E.input(b, { goTo: target });
  });
  const lift = (e) => {
    if (aimPointer && aimPointer.id === e.pointerId) { // the aim's finger (or button) let go: in the aim moment, it fires
      if (e.type === "pointerup" && b.aiming) { aimPointer.cx = e.clientX; aimPointer.cy = e.clientY; aimNow(); shoot(); }
      aimPointer = null;
      return;
    }
    if (pointer && pointer.id === e.pointerId) pointer = null;
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") mouseAim = null; });
  if (AIMING) { canvas.style.cursor = "crosshair"; claimRightStick(true); }
  $(".lb-aimtog").onclick = (e) => { e.stopPropagation(); toggleAim(); };
  // the ground line: a tap shows its whole text over the arena's foot for a few seconds (another tap hides it)
  {
    const gl = $(".lb-ground");
    let shut = 0;
    const flip = () => {
      if (!gl.classList.contains("more")) return;
      clearTimeout(shut);
      const open = gl.classList.toggle("open");
      if (open) shut = setTimeout(() => gl.classList.remove("open"), 5000);
    };
    gl.onclick = (e) => { e.stopPropagation(); flip(); };
    gl.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
  }
  applyAim();
  /** Where the player is aiming now (a point in the world), told to the battle; null = at the rival. */
  function aimNow() {
    if (!AIMING) return null;
    let p = null;
    const me = v.me;
    if (!manualAim) { E.input(b, { aim: null }); return null; } // (Auto aim: at the foe)
    const stick = padAim();
    const tilt = Math.hypot(stick.x, stick.y);
    if (tilt > 0.35) { stickAim = { x: stick.x / tilt, y: stick.y / tilt, tilt: Math.min(1, tilt) }; setDevice("pad"); }
    if (btnAim && btnAim.moved) { // a move's button dragged: that way from the creature, further the further it is dragged
      const dx = btnAim.cx - btnAim.x0, dy = btnAim.cy - btnAim.y0, len = Math.hypot(dx, dy) || 1;
      const reach = 40 + 190 * Math.min(1, len / 90);
      p = clampWorld({ x: me.x + (dx / len) * reach, y: me.y + (dy / len) * reach });
    } else if (aimPointer) p = clampWorld(toWorld({ clientX: aimPointer.cx, clientY: aimPointer.cy }));
    else if (stickAim && device === "pad") { const reach = 40 + 190 * stickAim.tilt; p = { x: me.x + stickAim.x * reach, y: me.y + stickAim.y * reach }; }
    else if (mouseAim && device !== "touch") p = clampWorld(toWorld({ clientX: mouseAim.cx, clientY: mouseAim.cy }));
    E.input(b, { aim: p });
    return p;
  }

  /** (prototype card_marks; the owner's pick, 2026-12-29) A move that would not reach the foe: nothing goes off and nothing is
   * used up, the card shakes its head and stays ready. With no foe about, a press swings as ever. */
  const tooFar = (s) => !!(marks && s.ready && s.inRange === false && !marks.nobody());
  function nope(id) { const m = moveEls.find((x) => x.id === id); if (!m) return; m.btn.classList.remove("nope"); void m.btn.offsetWidth; m.btn.classList.add("nope"); }
  /** A press that can't go: its card shakes its head, and says why where it doesn't say so already (too far, its seconds, "Stunned"). */
  function cannot(id, s) {
    const m = moveEls.find((x) => x.id === id), card = m && m.btn.querySelector(".lh-card");
    if (m && !m.btn.classList.contains("cd-held")) nope(id); // (one in the hand shakes on its way home)
    const none = noFoe(s);
    if (!card || !s || (!none && !["busy", "fainted"].includes(s.why)) || card.querySelector(".lh-why")) return;
    const say = h(`<span class="lh-why" role="status"></span>`);
    say.textContent = none ? t("No foe in sight") : t("Not yet");
    card.append(say);
    setTimeout(() => say.remove(), 900);
  }

  // A press a moment too early (just after an answer, in the "Ready" moment after a window, in the middle of a move, thrown or
  // stunned by a blow, a card ready within SOON_S) isn't lost: the last one is remembered and goes once, as soon as it may.
  const SOON_S = 0.3, WISH_MS = 1500, PASSES = ["busy", "stunned", "cooldown"];
  let wish = null, sent = null; // {slot, heavy, hand: its pixels are still to come, from: not before (the battle's time), again}, and what was last asked of the battle
  const noFoe = (s) => !!v.adv && v.adv.engaged == null && !!s && s.ready && s.kind === "attack"; // (Adventure: an attack with nothing near to aim at, or only a hidden one: the battle drops the press, advbattle.js input)
  const resting = () => still && !windowUp && pausedBy === 0;
  const early = () => resting() || !!quizShown || performance.now() < holdUntil;
  function wishTick(now) {
    if (b.quiz || b.aiming || b.over || closed || v.me.fainted || pausedBy > 0 || (paused() && !resting())) { wish = null; return; }
    if (early()) return;
    const w = wish, id = b.mine[v.index.me].moves[w.slot], s = v.moves.find((x) => x.id === id);
    if (!s) { wish = null; return; }
    if (s.ready && v.time >= w.from) {
      wish = null;
      const m = w.hand && !tooFar(s) && PIXELS && !fliesUp(w.slot, w.heavy) && moveEls.find((x) => x.id === id), card = m && m.btn.querySelector(".lh-card");
      if (card) { const r = card.getBoundingClientRect(); PIXELS.go(card.pcArt, { x: r.left + r.width / 2, y: r.top + r.height / 2, w: card.offsetWidth }, w.heavy ? "heavy" : "tap"); }
      use(w.slot, w.heavy, w.again);
    } else if (s.left > SOON_S || (s.why && !PASSES.includes(s.why)) || now > (w.until ||= now + WISH_MS)) { wish = null; cannot(id, s); }
  }
  /** The battle itself said no. Only busy: once more, when it may. */
  function refused(ev) {
    if ((ev.why === "busy" || ev.why === "stunned") && sent && sent.id === ev.move && !sent.again) wish = { slot: sent.slot, heavy: sent.heavy, from: b.cardWait || 0, until: performance.now() + WISH_MS + 300, again: true };
    else cannot(ev.move, { why: ev.why });
  }

  // ----- holding a move for its heavy version (the rebalanced moves) -----
  /** An attack's place pressed down (HOLDING): starts the hold, or false when the press is something else (an answer, a
   * move that isn't ready or isn't an attack: use() deals with it as before). */
  function press(slot, via) {
    if (!HOLDING || pressing || snap || b.over || closed || b.quiz || b.aiming || quizShown || performance.now() < holdUntil) return false;
    const id = b.mine[v.index.me].moves[slot];
    const s = id && v.moves.find((x) => x.id === id);
    if (!s || !s.heavy || !s.ready || tooFar(s) || noFoe(s)) return false;
    pressing = { slot, id, at: performance.now(), ...via };
    E.input(b, { hold: id });
    return true;
  }
  function stopHold(p = pressing) {
    pressing = null;
    if (!p) return null;
    E.input(b, { hold: null });
    const m = moveEls.find((x) => x.id === p.id);
    if (m) { m.btn.style.setProperty("--hold", "0"); m.btn.classList.remove("holding"); m.last = ""; if (marks) { marks.held(m.btn, false); marks.charging(m.btn, null); } }
    return p;
  }
  /** Let go before the button filled: the normal version (or nothing, `cancel`). */
  function letGo(cancel = false) {
    const p = stopHold();
    if (p && !cancel) use(p.slot);
  }
  /** (prototype slim_moves) The button is full and the heavy version goes: for a moment it says so, in more than a colour:
   * its pill reads "Heavy", a light rim runs round its whole outline, and it gives a small bounce (app.css .full). */
  function showFull(id) {
    const m = moveEls.find((x) => x.id === id);
    if (!m) return;
    const pill = m.btn.querySelector(".lb-pill"), num = m.btn.querySelector(".lb-cd .lb-pn"), own = pill.dataset.own || pill.textContent;
    pill.textContent = t("Heavy");
    if (num) m.btn.querySelector(".lb-cd").replaceChildren(num); // (the pill has the word)
    m.full = true;
    m.btn.classList.add("full");
    setTimeout(() => { m.full = false; m.last = ""; m.btn.classList.remove("full"); pill.textContent = own; }, FULL_MS);
  }
  /** Every frame: fill the held button; full, the heavy version goes; anything that stops the battle stops the hold. */
  const STILL_MS = 120;
  const HELD_S = WORDS && MAGIC && !(NET && !ADV && !RAID) ? PRESS_S : HOLD_S; // (between two people both hold as long as an older app asks)
  const SNAP_MS = WORDS && MAGIC ? 90 : 0; // full, the card is bright for this long, and then it goes
  let snap = null;
  function holdTick(now) {
    if (snap) {
      const p = snap;
      if (b.quiz || b.over || v.me.fainted || paused()) { snap = null; stopHold(p); return; }
      if (now - p.full < SNAP_MS) return;
      snap = null;
      stopHold(p);
      if (SLIM) showFull(p.id);
      use(p.slot, true);
      return;
    }
    if (!pressing) return;
    if (b.quiz || b.aiming || b.over || v.me.fainted || paused()) { stopHold(); return; }
    if (pressing.pad && !actionHeld(pressing.pad)) { letGo(); return; }
    if (pressing.drag) { // (card_drag: it charges only while the card is held still over the fight, so a drag is a tap and a heavy one is meant; full, it stays full)
      if (pressing.full) return;
      if (now - pressing.moved < STILL_MS || !DRAG.over(pressing.pointer)) { pressing.at = now; unheld(pressing.id); return; }
    }
    const k = (now - pressing.at) / (HELD_S * (ADV && v && v.adv ? v.adv.holdK : 1) * 1000);
    if (k >= 1 && pressing.drag) { pressing.full = true; const m = moveEls.find((x) => x.id === pressing.id); if (m) { m.btn.style.setProperty("--hold", "1"); if (marks) marks.charging(m.btn, 1, m.element, calm()); } sfx(SNAP_MS ? "charged" : "tick"); return; } // (it waits for the finger)
    if (k >= 1 && PIXELS && pressing.pointer !== undefined && !fliesUp(pressing.slot, true)) { const c = moveEls.find((x) => x.id === pressing.id).btn.querySelector(".lh-card"), r = c.getBoundingClientRect(); if (canUse(pressing.slot)) PIXELS.go(c.pcArt, { x: r.left + r.width / 2, y: r.top + r.height / 2, w: c.offsetWidth }, "heavy"); }
    if (k >= 1 && SNAP_MS) { // (from here it goes, let go or not)
      const m = moveEls.find((x) => x.id === pressing.id);
      snap = { ...pressing, full: now };
      pressing = null;
      if (m) { m.btn.style.setProperty("--hold", "1"); marks.charging(m.btn, 1, m.element, calm()); }
      sfx("charged");
      return;
    }
    if (k >= 1) { const p = stopHold(); if (SLIM) showFull(p.id); use(p.slot, true); return; }
    const m = moveEls.find((x) => x.id === pressing.id);
    if (!m) return;
    m.btn.style.setProperty("--hold", k.toFixed(3));
    if (marks) marks.charging(m.btn, k, m.element, calm());
    if (!m.btn.classList.contains("holding")) {
      m.btn.classList.add("holding");
      const s = v.moves.find((x) => x.id === pressing.id);
      const paid = v.adv && v.adv.chosen && !(s && s.finish) ? v.adv.chosen.held : 0; if (marks && paid) marks.held(m.btn, true); // (Adventure, prototype adv_card_moments: a held attack asks a card and hits this many times as hard)
      if (paid) m.btn.querySelector(".lb-pill").textContent = t("1 card");
      numbered(m.btn.querySelector(".lb-cd"), "Heavy {0}", s && s.heavy ? s.heavy * (paid || 1) : "");
      if (marks && s && s.heavy) m.btn.querySelector(".lb-cd").textContent = String(s.heavy * (paid || 1)); // (the word had no room on the card)
      m.last = "holding";
    }
  }
  /** How far the player's creature has charged a held move, 0..1, for its glow (the screen's own hold, or the engine's). */
  const heldShare = (side) => (side === "me" && wind && v.time < wind.at + wind.s ? Math.max(0.2, (v.time - wind.at) / wind.s) : side === "me" && snap ? 1 : side === "me" && pressing ? Math.min(1, (performance.now() - pressing.at) / (HELD_S * (ADV && v && v.adv ? v.adv.holdK : 1) * 1000)) : v[side].hold ? v[side].hold.t : 0);

  /** A move's place pressed (a button, a key, the controller): its move, or in a question its answer. `heavy`: it was
   * held (HOLDING), its heavy version. */
  function use(slot, heavy = false, again = false) {
    if (b.over || closed || snap) return;
    if (b.quiz) { const i = PLACES.findIndex((p) => p.slot === slot); if (i >= 0) choose(i); return; }
    if (b.aiming) { aimNow(); shoot(); return; } // the aim moment: any move's button fires
    const id = b.mine[v.index.me].moves[slot];
    if (!id) return;
    if (early()) { wish = { slot, heavy, from: 0 }; return; }
    wish = null;
    const s = v.moves.find((x) => x.id === id);
    if (s && !s.ready && s.left <= SOON_S && PASSES.includes(s.why)) { wish = { slot, heavy, from: 0 }; return; }
    if (s && (!s.ready || tooFar(s) || noFoe(s))) { cannot(id, s); return; }
    sent = { id, slot, heavy, again };
    E.input(b, heavy ? { attack: id, heavy: true } : { attack: id });
  }
  const onKey = (e) => {
    if (closed || document.querySelector(".modal-back")) return;
    if (e.key !== "Escape" && typingIn(e.target)) return; // (letters in a card's notes are letters: J and K went missing there, 2026-12-31)
    if (bigMap && !e.repeat && !b.over && bigMap.key(e)) { e.preventDefault(); return; }
    if (STEER_KEYS[e.code]) {
      setDevice("keys");
      if (!b.quiz || WALK) held.add(e.code);
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    const place = PLACES.find((p) => p.keys.includes(k));
    if (place && !b.over) { setDevice("keys"); e.preventDefault(); if (!press(place.slot, { key: e.code })) use(place.slot); return; }
    if (k === "h" && b.quiz) { e.preventDefault(); useHint(); return; }
    if (k === "p" && !b.quiz) { e.preventDefault(); drinkPotion(); return; }
    if (b.aiming && (e.key === " " || e.key === "Enter")) { e.preventDefault(); aimNow(); shoot(); return; }
    if (e.key === "Escape" && e.repeat && feature("cancel_card")) { e.preventDefault(); return; } // (held down after it cancelled a card: it doesn't pause as well)
    if (e.key === "Escape" && !b.over) { e.preventDefault(); if (!cancelQuestion()) pause(); }
  };
  const onKeyUp = (e) => { held.delete(e.code); if (pressing && pressing.key === e.code) letGo(); };
  const onBlur = () => { held.clear(); if (pressing) stopHold(); if (DRAG && DRAG.on()) fingers.clear(); };
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  // The controller: the left stick and the D-pad walk (read every frame); the face buttons are the four places.
  const slotOf = (action) => PLACES.find((p) => p.action === action).slot;
  const moveHint = (action) => () => {
    if (b.quiz) return t("Answer");
    const id = b.mine[v.index.me] && b.mine[v.index.me].moves[slotOf(action)];
    return id ? moveById(id).name : null;
  };
  const padAction = (action) => ({ run: () => { setDevice("pad"); if (!press(slotOf(action), { pad: action })) use(slotOf(action)); }, hint: moveHint(action) });
  const walking = { run: () => setDevice("pad"), hint: () => null };
  let releasePad = controllerArea("battle", {
    move1: padAction("move1"), move2: padAction("move2"), move3: padAction("move3"), move4: padAction("move4"),
    walkUp: walking, walkDown: walking, walkLeft: walking, walkRight: walking,
    hint: { run: useHint, can: () => !!b.quiz && b.hints > 0 && !b.quiz.hinted },
    // (a question's four answers are the face buttons, B among them: its Cancel is the potion's button, idle then)
    potion: { run: () => { if (!cancelQuestion()) drinkPotion(); }, can: () => canDrink() || !!(CANCEL && b.quiz && b.quiz.side === "me"), ...(CANCEL ? { hint: () => (b.quiz ? t("Cancel") : t("Potion")) } : {}) },
    help: { run: () => pause(true), hint: () => t("How to play") },
    pause: { run: () => pause(), hint: () => t("Pause") },
  });

  function steer() {
    let x = 0, y = 0;
    for (const code of held) { x += STEER_KEYS[code][0]; y += STEER_KEYS[code][1]; }
    const pad = padSteer();
    if (pad.x || pad.y) setDevice("pad");
    x += pad.x;
    y += pad.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return len > 0.05 ? { x, y } : null;
  }

  /** The player could walk this moment, and with a keyboard: for the W A S D hint. (A tablet with a keyboard is still a
   *  tablet, and a controller has its own stick.) */
  const canWalkByKeys = () => device === "keys" && !finger.matches && !padInUse()
    && arenaIn && gate.settled && !paused() && !b.over && !b.aiming && !v.me.fainted
    && (WALK || (!b.quiz && !quizShown && performance.now() >= holdUntil));

  // ----- potions (battles with wild creatures only) -----
  const canDrink = () => v.potion && game.items.potion > 0 && !b.quiz && !v.me.fainted && v.me.hp < v.me.max;
  function drinkPotion() {
    if (!canDrink()) return;
    const amount = usePotion(b);
    if (!amount) return;
    game.items.potion--;
    saveGame();
    sfx("lucky");
    numbers.push({ text: `+${amount}`, x: v.me.x, y: v.me.y - 46, t: 0, color: "#7dffb0" });
    play("heal", null, v.me.x, v.me.y);
  }
  function paintExtra() {
    const box = $(".lb-extra");
    const can = canDrink();
    if (box.dataset.can === String(can)) return;
    box.dataset.can = String(can);
    box.innerHTML = "";
    if (!can) return;
    const btn = h(`<button type="button" class="lb-potion">${icon("potion")}<span></span></button>`);
    btn.title = t("Potion ({0}): half its health back, once a battle", game.items.potion);
    btn.lastElementChild.textContent = lineEl ? `${t("Potion")} ×${game.items.potion}` : btn.title; // (battle_same: a short one over the picture)
    btn.onclick = drinkPotion;
    box.append(btn);
  }

  // ----- the player's own card for an attack (prototype battle_same; battlecard.js) -----
  const cards = CARDS ? cardFight({ b, wrap: el, arena: $(".lb-arena"), canvas, foot: lineEl, over: () => b.over || closed, ...(NET ? { engine: NET.engine } : {}),
    tell: (events) => { pending = [...(pending || []), ...events]; } }) : null; // (shown once the world carries on)

  // ----- pausing -----
  // (the app away holds it still too: no frames come then. The page's "hidden" isn't asked: a phone that never said
  // "shown" again kept the battle frozen with the app in front, game/away.js)
  let pausedBy = 0; // how many things hold the battle still (the pause box, the leave box)
  const ALONE = HOLDS || !!NET.practice; // (nobody else is in it: a window stands the world still)
  // (any window over the fight, and the moment after it: safewindow.js, one rule for all of them; asked once a frame)
  const windows = windowWatch(el), wordShield = wordsShield();
  let windowUp = false, still = false, covered = false, waited = false, sign = null;
  function readWindows(now) {
    const w = windows.read(now, { cardOpen: !!(b.quiz && b.quiz.card), sealed: !!(NET && NET.sealed && NET.sealed()), over: b.over });
    if (w.open && !windowUp) { held.clear(); if (pressing) stopHold(); pointer = null; } // (a key or a finger let go over the window is never told here)
    windowUp = w.open;
    // (all cards done: the picture above the card says that the fight waits; with others the shield's own sign is there)
    const waits = ALONE && !b.over && !!el.querySelector(".rp-dock .rv-panel:not([hidden]) > .rv-finish");
    if (waits) waited = true;
    else if (waited && !(b.quiz && b.quiz.card) && !el.querySelector(":scope > .rp-dock:not(.lb-quiz)")) { waited = false; windows.rest(now); w.still = true; } // (after so long away from the fight: a moment before anything on its way lands)
    const says = !ALONE || b.over ? "" : waits ? t("Paused") : w.still && !w.open ? t("Ready") : "";
    if (says !== (sign ? sign.lastElementChild.textContent : "")) {
      if (sign) { sign.remove(); sign = null; }
      if (says) {
        sign = h(`<div class="lb-paused${waits ? "" : " ready"}" role="status"><i aria-hidden="true"></i><span></span></div>`);
        sign.lastElementChild.textContent = says;
        $(".lb-arena").append(sign);
      }
    }
    still = ALONE && w.still;
    // (the words' windows: the shield on the creature, and a moment after them; the card's own buttons go, the window has its way back)
    const words = !b.over && !!(document.querySelector(".cw-back") || el.querySelector(".rp-dock .rv-panel:not([hidden]) > .rv-finish"));
    if (words !== el.classList.contains("words-up")) el.classList.toggle("words-up", words);
    worn = HOLDS && !b.over ? wordShield.tick(now, { up: words, busy: paused() || !!(b.quiz && b.quiz.card) || !!el.querySelector(":scope > .rp-dock:not(.lb-quiz)") }) : NOT_WORN;
    if (worn.on && !paused()) E.input(b, { safe: worn.left });
    if (!ALONE && RAID && covered !== w.open) { covered = w.open; E.input(b, { cover: covered }); }
  }
  const paused = () => pausedBy > 0 || still;
  // (another box may hold the battle still too: the Adventure bag, advbag-ui.js; returns its let-go, or null when the
  // battle can't hold: over, a question up, or against a person)
  el.lbHold = () => {
    if (b.over || closed || b.quiz || !HOLDS) return null;
    pausedBy++;
    let on = true;
    return () => { if (on) { on = false; pausedBy--; } };
  };
  /** A question on screen goes out of sight while a box holds the battle (its seconds stop with the battle: the
   *  owner, v0.94.0, "Sometimes the X button doesn't bring up the menu to leave. It can take like 4 to 5 times"; it
   *  used to do nothing while a question was up, and in a busy Adventure fight one nearly always is). Out of sight, so
   *  the box is no time to study it; Carry on brings it back with the seconds it had. Returns: put it back. */
  function hideQuiz() {
    const box = quizShown ? $(".lb-quiz") : null;
    if (!box) return () => {};
    box.style.visibility = "hidden";
    return () => { box.style.visibility = ""; };
  }
  async function pause(help = false) {
    if (b.over || closed || pausedBy) return;
    if (!HOLDS) { if (!help) leave(); return; } // (a battle against a person can't be paused: Escape asks about leaving; an Adventure run is one person's and can)
    pausedBy++;
    held.clear();
    const unhide = hideQuiz();
    const within = b.quizS === 5 ? t("Use a move with its button: a question about one of your words comes up and the battle waits. Answer within 5 seconds or the move fails.")
      : t("Use a move with its button: a question about one of your words comes up and the battle waits. Answer within {0} seconds or the move fails.", String(b.quizS));
    const race = RACING ? ` ${t("Your rival answers too: if it is right first, your attack does half damage. When it attacks, a question comes up for you: answer right before it to take half damage.")}` : "";
    const text = CARDS || (STONE && ADV) ? `${t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or click or drag on the arena.")} ${t("Use a move with its button: one of your flashcards comes up and the battle waits. Mark it honestly: the move goes either way. Step out of the way when the other side attacks.")} ${t("The ground matters: look under your creature to see what it does.")}`
      : RAID && !ADV ? `${t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or click or drag on the arena.")} ${t("The ground matters: look under your creature to see what it does.")}`
      : race ? `${t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or click or drag on the arena.")} ${within}${race} ${t("The ground matters: look under your creature to see what it does.")}`
      : AIMING
      ? `${t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or drag on the arena with one finger.")} ${within} ${t("After a right answer the battle waits a moment more while you aim: click or tap where the move should go (or point the right stick and press a button). Before that, the mouse, a second finger or the right stick aims; with no aim it goes at the rival.")} ${t("The ground matters: look under your creature to see what it does.")}`
      : `${t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or click or drag on the arena.")} ${within} ${t("The ground matters: look under your creature to see what it does.")}`;
    const says = WORDS && MAGIC && (CARDS || (ADV && feature("adv_cards"))) ? [...(STONE && !help ? [] : [t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or click or drag on the arena.")]), ...helpLines(!!v.adv && "finish" in v.adv, { wake: WAYSTONE_CARDS, blows: breakBlows(FIN.breaks.length - 1) }), t("The ground matters: look under your creature to see what it does.")].join("\n") : text;
    const KEPT = ADV && NET.leaving; // (prototype adv_resume: an Adventure run is saved as it is left)
    const go = STONE && pausePageOn() ? await pausePage({
      leave: KEPT ? t("Leave and save") : t("Leave the battle"), stay: t("Keep playing"), helpFirst: help, checks: !!(CARDS || ADV), dress: stoneBox,
      help: [walkWords(padInUse() ? "pad" : device), ...helpOf(says)],
      words: (CARDS || ADV) && feature("practice_cards") && !el.classList.contains("rp-on") ? changeWords : null, // (not with a card on the table: that one is of the words chosen before)
      ground: !ADV && groundHere(), hints: ADV && NET.hintsHere ? NET.hintsHere() : null, crew: ADV && NET.crewHere ? NET.crewHere() : null,
    }) : await pauseBox(help ? t("How to play") : t("Paused"), says, KEPT ? { leave: t("Leave and save"), stay: t("Keep playing") } : undefined, STONE && !help ? t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or click or drag on the arena.") : ""); // (not named leave: that is the X's function, called above)
    pausedBy--;
    unhide();
    if (!go || closed) return;
    if (KEPT) NET.leaving.save();
    saveGame(); // (the answers so far still count)
    close();
  }
  /** (pause_page) How to play without its first sentence, how to walk (said for what the player holds): a paragraph each. */
  const helpOf = (says) => { const walk = [t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or click or drag on the arena."), t("Walk with the left stick, the D-pad, W A S D or the arrow keys, or drag on the arena with one finger.")].find((w) => says.startsWith(w)); return (walk ? says.slice(walk.length) : says).split("\n").map((x) => x.trim()).filter(Boolean); };
  const groundHere = () => { const g = $(".lb-ground"); return g && g.dataset.full && !g.classList.contains("none") ? g.dataset.full : ""; };
  async function changeWords(m) { const { openChangeWords } = await import("./changewords.js"); if (m.el.isConnected) openChangeWords({ picked: () => m.close(), leaveTo: (hash) => { m.close(); setTimeout(() => el.lbLeaveTo(hash)); } }); }
  /** (battle_stone) A box of a few words and buttons in the same stone. */
  function stoneBox(back) {
    if (!stone || !stone.loaded()) return;
    back.classList.add("st-box");
    if (pausePageOn()) pageLook(back);
    stone.dress(back);
    boxStop();
    boxStop = slabUnder(back, back.querySelector(".modal-box"), "");
  }
  let boxStop = () => {};
  /** The pause box: how to play, "Carry on" (highlighted) or leave. Resolves to true to leave. */
  function pauseBox(title, text, words = null, brief = "") { // (`brief`, battle_stone: only this much at first, all of it behind "How to play")
    return new Promise((resolve) => {
      let leave = false;
      const m = openModal({ title, onClose: () => resolve(leave) });
      const p = h(`<p class="muted confirm-text"></p>`);
      p.textContent = text;
      const row = h(`<div class="confirm-buttons"><button type="button" class="ghost">Leave the battle</button><button type="button" class="primary">Carry on</button></div>`);
      if (words) { row.firstElementChild.textContent = words.leave; row.lastElementChild.textContent = words.stay; }
      row.firstElementChild.onclick = () => { leave = true; m.close(); };
      row.lastElementChild.onclick = () => m.close();
      const share = CARDS || ADV ? readingShareLine() : null; // (where one's own flashcards come up: how many are reading checks)
      m.body.append(p, ...(share ? [share] : []), row);
      if (brief && (CARDS || ADV) && feature("practice_cards") && !el.classList.contains("rp-on")) { // (not with a card on the table: that one is of the words chosen before)
        const words = h(`<button type="button" class="ghost st-more"></button>`);
        words.textContent = t("Change words");
        words.onclick = () => changeWords(m);
        row.before(words);
      }
      if (brief) {
        const all = h(`<button type="button" class="ghost st-more"></button>`);
        all.textContent = t("How to play");
        all.onclick = () => { p.textContent = text; p.style.whiteSpace = "pre-line"; p.tabIndex = -1; all.remove(); p.focus(); }; // (the stone under it follows by itself)
        p.textContent = brief;
        p.after(all);
      }
      const ground = STONE && !ADV ? $(".lb-ground") : null; // (what the ground under the creature does: in the window it is a picture only; Adventure's satchel says it there)
      if (ground && ground.dataset.full && !ground.classList.contains("none")) { const g = h(`<p class="muted confirm-text"></p>`); g.textContent = t("The ground here: {0}", ground.dataset.full); p.after(g); }
      if (brief && NET && NET.pauseMore) NET.pauseMore(m.body); // (prototype boss_hints: Hint, and how many of them)
      stoneBox(m.el);
      row.lastElementChild.focus();
    });
  }
  $(".lb-pause").onclick = () => pause();
  if (!HOLDS && SAME) $(".lb-pause").style.visibility = "hidden"; // (its place is kept: the two bars are as long as in Adventure)
  else if (!HOLDS) $(".lb-pause").hidden = true; // (two people: nobody can stop the other's battle; an Adventure run is one person's)

  // ----- leaving (the X in the corner; the phone's back gesture presses it, gamepad.js closeTopBox) -----
  // It asks first, with Carry on highlighted, and leaving ends the fight as "Leave the battle" in the pause box always
  // has: no reward and nothing lost (the answers given so far still count for their words). On the end card it is
  // Done (the result was paid as the card came up). With a question on screen too (one tap, always: the owner, v0.94.0):
  // the battle and the question's seconds stop, the question goes out of sight (hideQuiz), and leaving leaves its word
  // unmarked; not in the moment between the last hit and the end card.
  async function leave() {
    if (closed || pausedBy) return;
    if (b.over) { if ($(".lb-end").innerHTML) close(); return; }
    const holds = HOLDS; // (against a person the battle carries on while the box is up, the question in sight)
    if (holds) pausedBy++;
    held.clear();
    const unhide = holds ? hideQuiz() : () => {};
    if (ADV && NET.leaving) { // (prototype adv_resume: leave and save, keep playing, or end the run)
      const way = await NET.leaving.ask(stoneBox);
      pausedBy--;
      unhide();
      if (way === "stay" || closed || b.over) return;
      if (way === "save") NET.leaving.save(); else NET.leaving.end();
      saveGame();
      close();
      return;
    }
    const go = ADV ? await pauseBox(t("Leave the run?"), t("The run ends here. The Item book keeps what you found, and the cards you answered still count for your words."))
      : RAID ? await pauseBox(t("Leave the raid?"), t("The others fight on without you. The answers you gave still count for your words."))
      : NET ? await pauseBox(t("Leave the battle?"), t("Leaving a ranked battle counts as a loss. The answers you gave still count for your words."))
      : await pauseBox(t("Leave the battle?"), t("The battle ends here, with no reward and nothing lost. The answers you gave still count for your words."));
    if (holds) pausedBy--;
    unhide();
    if (NET && go && !closed && !b.over) NET.quit(); // (ranked: leaving is a loss, told to the other player and the server)
    if (!go || closed) return;
    saveGame();
    close();
  }
  $(".lb-exit").onclick = () => leave();
  /** (prototype practice_cards) The cards' "Find words in Content" leaves the fight for that page: asked first, and said what
   *  becomes of the fight. An Adventure run is saved where it stands and "Back to your fight" waits on every page
   *  (fightback.js); no other fight can be saved. `putAway`: the cards, unmarked (their attack isn't used up). */
  el.lbLeaveTo = async (hash, putAway = () => {}) => {
    if (closed || pausedBy) return;
    if (b.over) { putAway(); close(); location.hash = hash; return; }
    const KEPT = ADV && NET.leaving;
    pausedBy++;
    const go = await pauseBox(t("Find new words?"), KEPT ? t("Your run is saved. Tap Back to your fight when you have your words.")
      : RAID && !(NET && NET.practice) ? t("A raid can't be saved. The others fight on without you.")
      : ADV ? t("This run can't be saved here. It ends if you go now.")
      : NET ? t("This battle can't be saved. Leaving it counts as a loss.")
      : t("This battle can't be saved. It ends if you go now, with nothing lost."), { leave: KEPT ? t("Save and go") : t("End it and go"), stay: t("Keep playing") });
    pausedBy--;
    if (!go || closed) return;
    putAway();
    if (KEPT) NET.leaving.save(); else if (ADV && NET.leaving) NET.leaving.end(); else if (NET && !ADV && !b.over) NET.quit();
    saveGame();
    close();
    location.hash = hash;
    if (KEPT) (await import("./fightback.js")).offerBack();
  };
  // Going to another app or tab with a question open counts as running out of time (else the word could be
  // looked up meanwhile); without one, the battle simply waits (the frames stop while it can't be seen).
  const onHide = () => { if (document.hidden && b.quiz && quizShown) settle(E.answer(b, null), null); };
  document.addEventListener("visibilitychange", onHide);

  // ----- the end -----
  function end() {
    if (closed || $(".lb-end").innerHTML) return;
    releasePad(); // the end card's buttons are moved between with the D-pad, as anywhere
    releasePad = () => {};
    const result = NET && NET.result ? NET.result() : battleResult(b);
    const paid = NET && NET.paid; // (the way home after the last boss: the fight before it was paid, its card says that pay, and nothing is paid twice)
    const pay = paid || finishBattle(game, { ...result, wellKnown: graduated }); // its XP: the words made well known
    saveGame();
    if (!paid) announce({ type: "battle", xp: pay.xp, tier: result.won ? "lucky" : "common" });
    if (setup.mode === "friend" && setup.rival && setup.rival.id) {
      social.reportBattle(setup.rival.id, result.won, { rating: game.rating, ...(setup.folder ? { folder: setup.folder } : {}) }).catch((e) => toast(t("Couldn't tell {0}: {1}", setup.rival.name, e.message), { error: true }));
    }
    import("./friends-game.js").then((m) => m.publishNow(true));
    if (result.won) winFlare();
    sfx(result.won ? "jackpot" : "surprise");
    if (!paid) for (const id of pay.badges) badgeToast(id);
    // (Adventure: walked through a door in the world, no end card: on at once, the next area's words first; the owner's
    // decision 18, adventure-ui.js `through`)
    if (ADV && NET.through && NET.through(pay)) { NET.finish(result.won, null); close(); (setup.again || openBattleMenu)(); return; }
    const answers = b.answers || { right: 0, wrong: 0 };
    const lines = [
      `+${pay.xp} XP${pay.coins ? ` · ${icon("coin")} ${coinsSay(pay.coins)}` : ""}`,
      STONE && ADV ? "" : CARDS ? cardsInFights(answers.cards || 0) : // (Adventure says its cards itself, below)
        `${answers.right} right, ${answers.wrong} wrong${graduated ? ` · ${graduated} word${graduated === 1 ? "" : "s"} now well known` : ""}`,
      pay.rating ? `${icon("rating")} Skill ${pay.rating > 0 ? "+" : ""}${pay.rating} ${icon("arrow")} ${game.rating}` : "",
      pay.tags.includes("flawless") ? icon("trophy") + (CARDS ? " " + t("Won with every creature standing: the Champion colouring and the move Perfect Form are now open.") : " Not one wrong answer: the Champion colouring and the move Perfect Form are now open.") : "",
      pay.tags.includes("comeback") ? icon("trophy") + " Won from the brink: the Champion colouring and the move Second Wind are now open." : "",
      pay.egg ? icon("egg_mystery") + " The wild creature left you an egg." : "",
      pay.both ? `${icon("check")} A battle and your flashcards, both done today: +${pay.both.xp} XP · ${icon("coin")} ${coinsSay(pay.both.coins)}` : "",
      ...gymLines(pay.gym),
    ].filter(Boolean);
    const box = $(".lb-end");
    const card = h(`<div class="lb-end-card"><h2>${ADV ? (result.won ? t("The area is clear!") : t("The run is over")) : RAID ? (result.won ? t("Raid won!") : t("The boss got away")) : result.won ? "You won!" : "You lost this one"}</h2><div class="lb-end-lines"></div>
      <div class="lb-end-buttons"><button type="button" class="primary" id="lb-again">Battle again</button><button type="button" id="lb-done">Done</button></div></div>`);
    for (const line of lines) { const p = document.createElement("div"); p.innerHTML = line; card.querySelector(".lb-end-lines").append(p); } // numbers and fixed text only
    if (RAID && !ADV && result.won) raidTeam(card); // (the owner, picture 39 A: one victory picture for everyone, before each one's own rewards)
    if (RAID && !ADV) { // (picture 46 A) after the raid, never during it: a way to tell the developer what went wrong
      const note = h(`<p class="small muted rd-problem"><span></span> </p>`);
      note.firstChild.textContent = t("Raids are new. Found a problem?");
      note.append(problemLink("raids"));
      card.querySelector(".lb-end-buttons").before(note);
    }
    box.append(card);
    box.hidden = false; el.classList.add("over");
    card.querySelector("#lb-done").onclick = close;
    card.querySelector("#lb-again").onclick = () => { close(); (setup.again || openBattleMenu)(); };
    if (RAID && !ADV) card.querySelector("#lb-again").hidden = true; // (another raid is gathered from the raid's own panel)
    (RAID && !ADV ? card.querySelector("#lb-done") : card.querySelector("#lb-again")).focus({ preventScroll: true });
    card.pay = pay; // (the clear screen says it: adventure-ui.js cleared)
    if (NET) NET.finish(result.won, card.querySelector(".lb-end-lines"));
    if (feature("calm_finds")) foundList("battle", card.querySelector(".lb-end-lines"), { game: STONE });
    if (ADV) card.querySelector("#lb-again").textContent = NET.againLabel ? NET.againLabel(result.won) : t("New run"); // (after finish: the run knows if it goes on)
    if (STONE) endSlab(box, card, result.won, pay);
  }
  /** (battle_stone) The end on its slab at the foot of the screen (in the middle beside a wide picture), the wall lit behind it. */
  function endSlab(box, card, won, pay) {
    box.classList.toggle("lost", !won);
    const first = card.querySelector(".lb-end-lines").firstElementChild && [...card.querySelectorAll(".lb-end-lines > div")].find((d) => d.textContent.startsWith("+"));
    if (first) { first.className = "st-pay"; first.innerHTML = `<span>+${pay.xp} XP</span>${pay.coins ? `<span>${icon("coin", 24)}${coinsSay(pay.coins)}</span>` : ""}`; }
    endStop = slabUnder(box, card, won ? "win" : "lose");
  }
  /** The slab, the vine and their light under `card`, which stands at the foot of `box` (in its middle on a wide screen): the
   *  end, the pause and the box that asks before leaving. Returns the way to stop. */
  function slabUnder(box, card, mood) {
    const canvas = h(`<canvas class="st-end" aria-hidden="true"></canvas>`);
    box.prepend(canvas);
    let was = "", light = () => {};
    const lay = () => {
      const st = stone.step(), n = (v) => Math.round((v * 3) / STONE_PX), full = { w: box.clientWidth, h: box.clientHeight }, wide = full.w >= 560;
      const top = box.classList.contains("pp") && full.h < 640 ? n(4) : n(20); // (a low screen: the pause page has the vine's room)
      const W = Math.floor(Math.min(full.w, wide ? 480 : full.w) / st), foot = Math.max(n(3), Math.ceil((parseFloat(getComputedStyle(el.querySelector(".st-inset")).paddingBottom) || 0) / st));
      card.style.width = `${(W - 2 * n(2)) * st}px`;
      card.style.minHeight = "";
      card.style.maxHeight = `${Math.floor(full.h / st - foot - top - n(4)) * st}px`;
      const high = Math.ceil(card.offsetHeight / st), x = Math.floor((full.w / st - W) / 2) * st, y = (wide ? Math.max(top, Math.floor((full.h / st - high) / 2)) : Math.floor(full.h / st) - foot - high) * st;
      Object.assign(card.style, { left: `${x + n(2) * st}px`, top: `${y}px`, minHeight: `${high * st}px` });
      Object.assign(canvas.style, { left: `${x}px`, top: `${y - top * st}px` });
      const key = `${W}/${high}/${y}`;
      if (key === was) return;
      was = key;
      light();
      light = endWall(canvas, { W, H: top + high + (wide ? n(3) : foot + 1), slab: { x: n(2), y: top, w: W - 2 * n(2), h: high }, mood, step: st, calm: calm() });
    };
    lay();
    const seen = new ResizeObserver(lay);
    for (const n of [box, ...card.children]) seen.observe(n);
    return () => { seen.disconnect(); light(); };
  }
  let endStop = () => {};

  /** A won raid: every player's creature side by side, with their username (from their device: text only) and their
   * right answers; those whose creatures fainted too, those who left not. */
  function raidTeam(card) {
    const vv = viewNow();
    const strip = h(`<div class="lb-raid-team"></div>`);
    for (const pl of (vv.raid && vv.raid.players) || []) {
      if (pl.out) continue;
      const cell = h(`<div class="lb-raid-mate"><canvas width="${FRAME}" height="${FRAME}" aria-hidden="true"></canvas><strong></strong><span></span></div>`);
      cell.querySelector("strong").textContent = pl.me ? t("You") : String(pl.username || "").slice(0, 20);
      cell.querySelector("span").textContent = CARDS ? (pl.right === 1 ? t("1 card") : t("{0} cards", pl.right || 0)) : t("{0} right", pl.right || 0); // (nobody's own cards are "right")
      if (pl.look) composeCreature(pl.look, { eyes: "open", mouth: "smile" }).then((frame) => {
        const c = cell.querySelector("canvas");
        if (!frame || !c.isConnected) return;
        const g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.drawImage(frame, 0, 0);
      });
      strip.append(cell);
    }
    card.querySelector(".lb-end-lines").before(strip);
  }

  // ----- fitting the arena to the screen -----
  // The zoom (device pixels per game pixel) is picked once, when the battle opens, and kept for the whole fight (the
  // owner: the camera stays the same distance from the creature the entire fight). A new size of the screen only
  // changes how much of the arena shows; the zoom is picked again only if it would leave too small a window on the
  // world (a phone turned on its side).
  let zoom = 0, cineWas = 0, isleZoom = null, isleSeen = false;
  function fit() {
    const stage = $(".lb-stage");
    const sw = stage.clientWidth, sh = stage.clientHeight;
    if (!sw || !sh) return;
    const dpr = window.devicePixelRatio || 1;
    const dw = sw * dpr, dh = sh * dpr, cine = Number(el.dataset.cine) || 0;
    if (cine) zoom = cine; else if (cineWas) zoom = 0; // (prototype last_ending: the picture alone on the screen)
    cineWas = cine;
    // (Adventure's cards open beside the arena: the same zoom in what is left of it. On a phone held sideways that is a thin
    // strip, and the arena shrank to a quarter of its size for it and then stayed so for the rest of the fight)
    const cards = (ADV || SAME) && zoom && !!el.closest(".rp-on");
    if (!zoom || (!cards && !cine && (Math.floor(dw / zoom) < 220 || Math.floor(dh / zoom) < 160))) {
      let best = null;
      for (let px = 1; px <= 10; px++) {
        const w = Math.floor(dw / px), h = Math.floor(dh / px);
        if (best && (w < 220 || h < 160)) break;
        const off = Math.abs(Math.max(w, h) - VIEW_LONG);
        if (!best || off < best.off) best = { px, off };
      }
      zoom = best.px;
      // Smaller creatures (small_battlers) are drawn at about two thirds of the zoom, which made the battle look
      // zoomed out (the owner, 2026-11-28: "now it seems zoomed out farther than it used to be"). The camera comes
      // closer to match: a creature is as big on the screen as before, still small next to the houses and trees.
      if (SMALL) {
        for (let px = zoom + 1; px <= 12 && Math.round((zoom * 2) / 3) < best.px; px++) {
          if (Math.floor(dw / px) < 220 || Math.floor(dh / px) < 160) break; // (never too small a window on the world)
          zoom = px;
        }
      }
      // (the stone frame takes some of the picture's room: the ground is still drawn as large as without it, and never finer
      // than a pixel of the screen. The rule above goes by the picture's size alone, and on a small phone it came to half of one.)
      if (STONE) zoom = Math.max(zoom, Math.round(1.4 * dpr));
    }
    // (on the leviathan's island a small phone's view steps back, so that its shores are seen; and closer again afterwards)
    if (isleZoom != null) { zoom = isleZoom; isleZoom = null; }
    if (ADV && v && !cine && tallScene() && Math.floor(dh / zoom) < 200) { isleZoom = zoom; while (Math.floor(dh / zoom) < 200 && zoom > Math.max(1, Math.round(dpr))) zoom--; }
    const fullW = Math.floor(dw / zoom), fullH = Math.floor(dh / zoom);
    // never more than the arena (and the strip above it): then it all shows, centred
    const w = Math.min(fullW, W), h = Math.min(fullH, H + TOP);
    const resized = w !== viewport.w || h !== viewport.h, closer = zoom !== viewport.s;
    Object.assign(viewport, { w, h, s: zoom });
    if (resized || canvas.width !== w * RES()) {
      canvas.width = w * RES(); // (smaller creatures: as sharp as the screen; else one canvas pixel per game pixel)
      canvas.height = h * RES();
      ctx.imageSmoothingEnabled = false;
    }
    // the rival attacks only from inside what the player can see (livebattle.js `sight`)
    const sight = { w: fullW, h: fullH };
    if (!b.sight || b.sight.w !== sight.w || b.sight.h !== sight.h) E.input(b, { sight });
    canvas.style.width = `${(w * zoom) / dpr}px`;
    canvas.style.height = `${(h * zoom) / dpr}px`;
    mini.style.width = `${Math.round(Math.max(72, Math.min(128, sw * 0.24)))}px`;
    if (!resized) return;
    // The window on the world grew or shrank (the cards opening or closing, a row under the arena): the same ground stays
    // where it was on the screen, and the camera then follows the creature as ever. (It used to be put straight on the
    // creature, so the whole arena jumped each time: the owner, 2026-12-18.) Only a first fit, another zoom, or someone who
    // asked for less movement has it put there at once.
    if (closer || calm()) cam.ready = false;
    else if (cam.ready) { cam.x = inArena(cam.x, w, 0, W); cam.y = inArena(cam.y, h, -TOP, H); if (floorNow) cam.y = inArena(cam.y, h, floorTop() - TOP, floorFoot()); } // (Adventure's floors: kept to the creature's floor)
    // (its new size emptied the canvas, after this frame was drawn: drawn again before the browser shows it, so no blank blink)
    if (cam.at) { try { if (!cam.ready) moveCamera(0); draw(performance.now(), 0); placeFloats(); } catch { /* the next frame draws it */ } }
  }
  const ro = new ResizeObserver(() => fit());
  ro.observe($(".lb-stage"));
  window.addEventListener("resize", fit);

  // ----- the loop -----
  let closed = false;
  let last = 0;
  let frameFailed = false;
  // The next frame is booked first: a frame that fails is skipped and the battle carries on. (It was booked last, so
  // one frame's error stopped the battle for good with its buttons still there: it looked frozen.) The first failure
  // is logged, for finding it.
  function frame(now) {
    if (closed) return;
    requestAnimationFrame(frame);
    try { frameNow(now); } catch (err) { if (!frameFailed) { frameFailed = true; console.error("Battle frame failed:", err); } }
  }
  function frameNow(now) {
    if (!el.isConnected) { close(); return; } // its screen was taken away without closing it (another battle opened): stop
    if (now - lastTs < FRAME_MIN_MS) return; // (60 a second at most: lighting.js)
    if (SHOWS && SHOWS.laying()) return; // (a card is laid or cleared in this one: its work, and `fit` draws the picture in its new size after it)
    drew();
    lastTs = now;
    readWindows(now);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    if (NET && NET.watch && last) NET.watch((now - last) / 1000, pausedBy > 0); // (real time, also while a window or a card stands the world still: wayarrow.js)
    last = now;
    // (both creatures too: a first picture of each, so neither pops in after the arena shows)
    if (!arenaIn) arenaIn = (artReady(arenaFiles) && groundFiles && artReady(groundFiles) && (!CLEAR || CLEAR.failed || CLEAR.whole({ x: drawn.x, y: drawn.y, w: viewport.w, h: viewport.h })) && (RAID ? ["me"] : ["me", "foe"]).every((side) => [...frames].some(([k, f]) => f && k.startsWith(`${side}|`)))) || longEnough(now);
    if (arenaIn && !rested) el.classList.remove("st-wait");
    if (wish) wishTick(now);
    if (DRAG && DRAG.on() && ((paused() && !resting()) || b.quiz || b.over || b.aiming || (v && v.me.fainted))) fingers.clear(); // (whatever stops the fight sends a dragged card home)
    else if (DRAG && DRAG.on()) DRAG.warn((v.zones || []).some((z) => !z.landed && !z.heal) || !!v.foe.charging || v.fx.some((p) => p.warn && p.side !== "me") || !!(v.adv && v.adv.hazard && dangerZones(v.adv.hazard.cues).length)); // (a mark on the ground now; a boss merely about is none)
    const held1 = holdS > 0 && !paused(); // (a finishing blow has just landed: everything holds)
    if (held1) holdS -= dt;
    else if (!paused() && (arenaIn || NET) && !(!arenaIn && (WAITS || (NET.waits && NET.waits()))) && (now >= holdUntil || WALK || (NET && NET.guest))) {
      if (pending) { show(pending); pending = null; }
      holdTick(performance.now());
      const s = b.quiz && !WALK ? null : steer();
      if (s && walkTip) walkTip.walked(held.size > 0);
      if (s) { target = null; E.input(b, { move: s }); } else E.input(b, { move: null });
      if (AIMING && (!b.quiz || WALK)) aimNow();
      const events = E.step(b, dt);
      if (b.quiz && !quizShown && b.quiz.q && !b.quiz.done) { if (!WALK) held.clear(); showQuiz(b.quiz); }
      else if (!b.quiz && quizShown) settle(events, null); // the time ran out
      else show(events);
    }
    v = viewNow();
    if (RAID && v.raid && v.raid.mood !== moodShown) showMood(v.raid.mood);
    if (target && Math.hypot(v.me.x - target.x, v.me.y - target.y) < 5 && !pointer) target = null;
    if ((!b.quiz || WALK || SAME) && !b.aiming && !paused()) moveCamera(dt); // (battle_same: a card makes the picture smaller, the creature stays in it)
    // a mouse button or finger held on the arena: what is under it changes as the camera follows, so it keeps steering
    if (pointer && !pointer.focus && (!b.quiz || WALK) && !paused()) {
      const to = clampWorld(toWorld({ clientX: pointer.cx, clientY: pointer.cy }));
      if (!target || Math.hypot(to.x - target.x, to.y - target.y) >= 4) { target = to; E.input(b, { goTo: target }); }
    }
    if (walkTip) tipFrame(dt, canWalkByKeys());
    paintQuizTimer();
    // (the gate: until the arena is in, and while it fades in. After that no frame can be held back, arenaIn stays true,
    // so its copy of each frame, a whole pass over the screen's pixels, would only be thrown away)
    const gated = !arenaIn || !gate.settled;
    if (gated) { gate.begin("arena", now); if (!arenaIn) gate.miss(); } else if (!rested) { rested = true; gate.rest(); if (SOFTLY && SOFTLY.on) { const read = SOFTLY.spent(); for (const f of read) art.delete(f); releaseArt(read); } } // (the arena shows for good: the gate's copy and the pictures the ground was read from are let go of)
    const t0 = performance.now();
    let whole = !gated;
    try { draw(now, paused() || held1 ? 0 : dt); } finally { if (gated) whole = gate.end(now); }
    if (PIXELS) PIXELS.tick(); // (before the page is written to: it asks where the picture stands)
    // (the lighting: a steady slow spell, drawing busily, steps it down; room to spare steps it back up; not judged while
    // the arena loads or the battle is paused)
    if (!whole || paused() || !arenaIn) lightWatch.rest();
    else if ((litNow || canUp) && framePrev && lightWatch.add(now - framePrev, performance.now() - t0)) { stepDown(); lightLvAt = -1e9; }
    framePrev = now;
    placeFloats();
    if (Math.floor(now / 50) !== Math.floor((now - dt * 1000) / 50) || !miniBase) paintMini();
    paintHud();
    if (DRAG && !DRAG.on() && el.dataset.stone === "fight" && !b.quiz && v.time > 15) teachOnce(el);
    if (stone) stone.tick(now, v);
    if (SAME && now - namesAt > 500) { namesAt = now; for (const w of el.querySelectorAll(".lb-who")) if (!w.style.fontFamily && w.scrollWidth > w.clientWidth) { fitted.delete(w); fitOne(w); } } // (the pixel font can come in after the last measure: a name is never left cut with …)
    paintExtra();
    if (cards) cards.place();
  }

  function close() {
    if (closed) return;
    closed = true;
    if (cards) cards.stop();
    if (stone) { stone.stop(); says.stop(); endStop(); boxStop(); clearTimeout(groundTimer); }
    if (SHOWS) SHOWS.close();
    player.stop();
    stopDevice();
    releasePad();
    ro.disconnect();
    if (nameRoom) nameRoom.disconnect();
    if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener("loadingdone", fitAll);
    window.removeEventListener("resize", fit);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("visibilitychange", onHide);
    if (AIMING) claimRightStick(false);
    uncover();
    el.remove();
    if (NET) NET.stop();
  }

  if (NET) NET.attach({
    banner: () => banner(RAID ? t("Waiting for the raid…") : t("Waiting for {0}…", rivalName()), 1400),
    close: () => {
      if (closed) return;
      toast(RAID ? t("The connection to the raid was lost. Your answers still count for your words.")
        : t("The connection to {0} was lost. A dropped connection changes no points (only someone who keeps vanishing mid-battle loses them).", rivalName()));
      saveGame();
      close();
    },
    shut: close, // (without a word: the caller has said why)
  });
  warmUp("me", 0);
  if (!RAID) warmUp("foe", 0);
  buildMoves();
  paintHud();
  if (stone) stone.lay(); // (its picture has its own size before the zoom is picked)
  fit();
  v = viewNow();
  moveCamera(0);
  if (!(NET && NET.quiet)) banner(t("Go!"), 900); // (`quiet`: nothing to fight here, prototype road_fork)
  uncover = coverPage(); // (the page under it sleeps while it runs: coverpage.js)
  requestAnimationFrame(frame);
  return { close, battle: b };
}

