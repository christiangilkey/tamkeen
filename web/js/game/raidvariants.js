// Raid bosses unlike Adventure's guardians (prototype "raid_variants"; the owner, 2026-12-13, now that raids are the
// multiplayer mode: "I want raid bosses to be markedly different from the bosses in Adventure mode. Not entirely
// different, but maybe some colour swaps, some attack differences, some new mechanics, and maybe some variety in
// effects so the same boss isn't the same every single time it pops up"). His picks, raid decisions 1-7:
//   1-4  every colour version of the Marid, the Ifrit, the Si'lat and the Nasnas ("give them all the alternative colors
//        to make it more interesting and random"). Since 2026-12-19 never the normal one ("I don't want to ever see a
//        normal boss as a raid boss now"), and the one you will fight shows before the raid: one version for each of
//        the boss's days (raid.js raidVersion)
//   5 A  each boss its own trick at half health (The Forgetting keeps the word stones)
//   6 A  a new random mood every raid, about one raid in six none
//   7 B  Adventure's attack effects in each boss's raid colours
// The mood comes from the raid's seed (the server's, the same on every device), and the host sends both in its picture
// as well (crowdbattle.js snapshot). Nothing here changes a reward.
//
// The Adventure guardians share the raid bosses' drawings, moves and colours (raid.js BOSS_MOVES, BOSS_LOOK, the
// pictures in game-art/boss/<id>/), so everything raid-only is new: new files, new keys, new move ids (agreed with the
// Adventure foes chat, 2026-12-13).

import { lamp } from "./lampwords.js";

/** The moods (decision 6 A). `line` is said as the raid starts ({0}: the boss's name); `colour` its tag's and glow's. */
export const MOODS = {
  enraged: { name: "Enraged", line: "{0} is Enraged: it attacks sooner, but has less health.", colour: "#e83b3b", hp: 0.85, gap: 0.8 },
  frostbound: { name: "Frostbound", line: "{0} is Frostbound: it is slow, but its attacks hit harder.", colour: "#8fd3ff", walk: 0.65, warn: 0.3, hit: 1.08 },
  swarming: { name: "Swarming", line: "{0} is Swarming: little chasers come after everyone now and then.", colour: "#a2a947", every: 20 },
  echoing: { name: "Echoing", line: "{0} is Echoing: some attacks land a second time on the same spot.", colour: "#a884f3", share: 0.2, after: 1.5 },
  shrouded: { name: "Shrouded", line: "{0} is Shrouded: the arena is dark, and you see only round you.", colour: "#9babb2", sight: 110 },
  restless: { name: "Restless", line: "{0} is Restless: it jumps to a new spot now and then.", colour: "#f9c22b", every: 12 },
};
export const MOOD_IDS = Object.keys(MOODS);
/** About one raid in six has no mood (decision 6 A). */
export const CALM_SHARE = 1 / 6;

/** The versions each raid boss comes in (decisions 1-4: all of them); the normal one ("base") is Adventure's guardian
 * only. The drawings are the asset chat's: game-art/boss/<id>/<look>/{idle,attack,hit,faint}.png, the same frames as
 * the normal ones. A boss with none here has no turn as a raid boss (raid.js raidTurns), so add a version only once its
 * four pictures are in. `swap`: the colour changes shown to the owner (picture 1-4), the
 * brief for the drawings (a few beaten pictures are recoloured further). The Forgetting's three have drawing of their
 * own (spikes, flames, coins; his picks, 2026-12-19), so no `swap` makes them. A version has no name to show: every
 * screen gives the boss's main name only (the owner, 2026-12-19), and these ids never reach the page as text. */
export const LOOKS = {
  forgetting: {
    whiteout: {},
    burningpages: {},
    stolengold: {},
  },
  marid: {
    thunderhead: { swap: { "#323353": "#3e3546", "#484a77": "#625565", "#4d65b4": "#7f708a", "#4d9be6": "#9babb2", "#8fd3ff": "#c7dcd0", "#0b8a8f": "#f79617", "#0eaf9b": "#f9c22b" } },
    seaglass: { swap: { "#323353": "#0b5e65", "#484a77": "#0b8a8f", "#4d65b4": "#0eaf9b", "#4d9be6": "#30e1b9", "#8fd3ff": "#8ff8e2", "#0b8a8f": "#4d65b4", "#0eaf9b": "#4d9be6" } },
    nightbottle: { swap: { "#323353": "#45293f", "#484a77": "#6b3e75", "#4d65b4": "#905ea9", "#4d9be6": "#a884f3", "#8fd3ff": "#eaaded" } },
  },
  ifrit: {
    blueflame: { swap: { "#fb6b1d": "#4d65b4", "#f79617": "#4d9be6", "#f9c22b": "#8fd3ff", "#6e2727": "#323353", "#cd683d": "#484a77", "#ea4f36": "#4d65b4", "#f57d4a": "#4d9be6" } },
    ghostflame: { swap: { "#fb6b1d": "#239063", "#f79617": "#1ebc73", "#f9c22b": "#91db69", "#6e2727": "#165a4c", "#cd683d": "#239063", "#ea4f36": "#239063", "#f57d4a": "#1ebc73" } },
    whitehot: { swap: { "#fb6b1d": "#f9c22b", "#f79617": "#fbff86", "#f9c22b": "#ffffff", "#6e2727": "#9e4539", "#ea4f36": "#fbb954", "#f57d4a": "#fbff86" } },
  },
  silat: {
    autumn: { swap: { "#45293f": "#4c3e24", "#6b3e75": "#9e4539", "#905ea9": "#cd683d", "#694f62": "#6e2727", "#374e4a": "#4c3e24", "#547e64": "#676633", "#92a984": "#a2a947" } },
    moonlit: { swap: { "#45293f": "#323353", "#6b3e75": "#484a77", "#905ea9": "#4d65b4", "#694f62": "#3e3546", "#374e4a": "#625565", "#547e64": "#7f708a", "#92a984": "#c7dcd0" } },
    rosethorn: { swap: { "#45293f": "#753c54", "#6b3e75": "#a24b6f", "#905ea9": "#cf657f", "#694f62": "#831c5d" } },
  },
  nasnas: {
    ashen: { swap: { "#966c6c": "#7f708a", "#ab947a": "#9babb2", "#694f62": "#625565", "#4c3e24": "#3e3546", "#676633": "#625565", "#6e2727": "#45293f" } },
    desert: { swap: { "#966c6c": "#cd683d", "#ab947a": "#e6904e", "#694f62": "#9e4539", "#4c3e24": "#6e2727", "#676633": "#9e4539" } },
    drowned: { swap: { "#966c6c": "#0b8a8f", "#ab947a": "#0eaf9b", "#694f62": "#0b5e65", "#4c3e24": "#165a4c", "#676633": "#0b5e65", "#6e2727": "#374e4a" } },
  },
};
/** Each version's own warning colours on the ground (a new key per version: raid.js BOSS_LOOK stays Adventure's too),
 * and the colour its attacks' effects are washed in (decision 7 B). Resurrect 64. */
export const LOOK_COLOURS = {
  "forgetting/whiteout": { fill: "#4d65b4", hi: "#ffffff" }, "forgetting/burningpages": { fill: "#b33831", hi: "#f9c22b" }, "forgetting/stolengold": { fill: "#831c5d", hi: "#fbff86" },
  "marid/thunderhead": { fill: "#625565", hi: "#f9c22b" }, "marid/seaglass": { fill: "#0b5e65", hi: "#30e1b9" }, "marid/nightbottle": { fill: "#6b3e75", hi: "#eaaded" },
  "ifrit/blueflame": { fill: "#323353", hi: "#4d9be6" }, "ifrit/ghostflame": { fill: "#165a4c", hi: "#91db69" }, "ifrit/whitehot": { fill: "#9e4539", hi: "#fbff86" },
  "silat/autumn": { fill: "#6e2727", hi: "#e6904e" }, "silat/moonlit": { fill: "#323353", hi: "#c7dcd0" }, "silat/rosethorn": { fill: "#753c54", hi: "#ed8099" },
  "nasnas/ashen": { fill: "#3e3546", hi: "#c7dcd0" }, "nasnas/desert": { fill: "#6e2727", hi: "#fbb954" }, "nasnas/drowned": { fill: "#0b5e65", hi: "#30e1b9" },
};
/** The colours of a boss in this version, or null for today's. */
export const lookColours = (boss, look) => (look && look !== "base" && LOOK_COLOURS[`${boss}/${look}`]) || null;

/** A number in [0, 1) from the raid's seed and a salt, the same on every device (no Math.random). */
export function seeded(seed, salt) {
  let x = ((seed >>> 0) ^ (salt >>> 0)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
/** This raid's mood (decision 6 A), or null: calm. */
export function moodFor(seed) {
  const r = seeded(seed, 0x6d6f6f64);
  if (r < CALM_SHARE) return null;
  return MOOD_IDS[Math.min(MOOD_IDS.length - 1, Math.floor(((r - CALM_SHARE) / (1 - CALM_SHARE)) * MOOD_IDS.length))];
}
const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
/** The versions `boss` can come in as a raid boss: never "base". */
export const versionsOf = (boss) => (has(LOOKS, boss) ? Object.keys(LOOKS[boss]) : []);
/** Is `look` one of them? ("base" isn't.) */
export const isVersion = (boss, look) => versionsOf(boss).includes(look);
/** A version's four pictures (game-art), or none for a boss in no version. */
export const raidSheets = (boss, look) => (isVersion(boss, look) ? ["idle", "attack", "hit", "faint"].map((a) => `boss/${boss}/${look}/${a}.png`) : []);
/** A version from the raid's seed, for a raid that wasn't given one; "base" only for a boss that has none. */
export function lookFor(boss, seed) {
  const list = versionsOf(boss);
  return list.length ? list[Math.min(list.length - 1, Math.floor(seeded(seed, 0x6c6f6f6b) * list.length))] : "base";
}
export const isMood = (id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(MOODS, id);

/** Each boss's own trick at half health (decision 5 A): The Forgetting keeps the word stones; for the other four, the
 * players answer word cards together, each in its own way. With the prototype off, every boss has the word stones.
 *   stones    4 stones round it; each right answer lights one for good; all lit breaks the shield
 *   lanterns  3 lanterns; a right answer lights one, but each burns only `lasts` s; all 3 lit at once breaks it
 *   bottle    1 bottle; `need` right answers from anyone within `window` s of the first, or Bottled Storm and start over
 *   copies    3 shadows of the boss, one its real voice (the host alone knows which); a right answer by a shadow shows
 *             whether it is the one; the real one breaks the shield
 *   halves    2 halves far apart; a right answer lights one for `lasts` s; both lit at once breaks it
 * 1 or 2 players get longer (`few`), as bossGap gives them more time between attacks; a solo raid stays about as
 * winnable as with the stones (raid-sim, re-simulated 2026-12-13). */
export const TRICKS = { forgetting: "stones", marid: "bottle", ifrit: "lanterns", silat: "copies", nasnas: "halves" };
export const TRICK = {
  stones: { spots: 4 },
  lanterns: { spots: 3, lasts: 15, few: 2, away: 0.8 },
  bottle: { spots: 1, window: 25, few: 1.2, need: (n) => (n <= 1 ? 6 : n === 2 ? 7 : 9) },
  copies: { spots: 3 },
  halves: { spots: 2, lasts: 15, few: 2.5, away: 1.1 },
};
export const isTrick = (k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(TRICK, k);
/** The words of each trick on the screen ({0}: the boss's name). */
export const TRICK_TEXT = {
  stones: { start: "The fog shields {0}: light the word stones!", who: "Light the stone", ok: "The stone lights up!", lit: "Stone lit!", guard: "The fog shields it",
    help: "At half its health the fog shields the boss: nothing hurts it. Follow the gold arrow to the word stones round it and answer a word at each. When all four are lit, the shield breaks and the boss is stunned." },
  lanterns: { start: "Fire shields {0}: light all three lanterns at once!", who: "Light the lantern", ok: "The lantern lights up!", lit: "Lantern lit!", guard: "The fire shields it", out: "A lantern goes out",
    help: "At half its health the Ifrit hides behind fire. Three lanterns stand round it: a right answer by one lights it, but only for a while. Light all three at once and the fire breaks." },
  bottle: { start: lamp("{0} hides in its bottle: answer together to seal it!", "{0} hides in its lamp: answer together to seal it!"), who: lamp("Seal the bottle", "Seal the lamp"), ok: lamp("The cork sinks in!", "The lid slides shut!"), lit: "{0} of {1}", guard: lamp("The bottle shields it", "The lamp shields it"), fail: lamp("Too slow: the bottle bursts!", "Too slow: the lamp bursts open!"),
    help: lamp("At half its health the Marid hides in its bottle. Stand by the bottle and answer words, everyone together: enough right answers in time seal it, and the Marid is stunned. Too slow, and a storm bursts out.", "At half its health the Marid hides in its lamp. Stand by the lamp and answer words, everyone together: enough right answers in time seal it, and the Marid is stunned. Too slow, and a storm bursts out.") },
  copies: { start: "{0} hides its voice in one of three shadows: find the real one!", who: "Is this the real one?", ok: "Right answer!", lit: "Not this one!", guard: "Its shadows shield it",
    help: "At half its health the Si'lat hides its voice in one of three shadows. Answer a word by a shadow to see whether it is the real one. Find it and the Si'lat is stunned." },
  halves: { start: "{0} splits in two: light both halves at once!", who: "Light this half", ok: "This half lights up!", lit: "Half lit!", guard: "Its halves shield it", out: "A half goes dark",
    help: "At half its health the Nasnas splits in two, far apart. A right answer by a half lights it for a while: light both at once and the Nasnas is stunned. Split up if you can!" },
};

/** Each boss's raid-only attacks (raid.js, `raid`), added to its own in raids with the prototype on. */
export const RAID_EXTRA = {
  forgetting: ["echo_fog", "closing_fog"], marid: ["chain_lightning", "bottle_undertow"], ifrit: ["lantern_wall", "flame_pillars"],
  silat: ["root_net", "whisper_lure"], nasnas: ["half_swap", "shadow_step"],
};
