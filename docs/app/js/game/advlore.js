// Adventure's story (prototype "adventure"; the lore team's file: game/WORLD-BIBLE.md is the canon, ADVENTURE-PLAN.md
// section 8 the plan). Data and pure functions only: no screen code, nothing imported from advbattle.js.
//
// The village remembers what you did out there: a run sets small flags in the game save (`game.advFlags`, a short
// list of words, kept from both devices when two saves meet: merge.js), and the Muffles' lines can wait for them
// ("adv seen-willow", "before adv seen-willow": muffle-script.js fits). Flags are the player's own: never sent anywhere, shown to friends or ranked.

/** Every flag a run may set (WORLD-BIBLE 7.1; the areas by their advareas.js ids). seen-<area>: walked into it once; clear-<area>: woke its Waystone once;
 * guardian-<id>: beat that guardian once; collector-1/3/10: beat the Word Collector that many times; market, lark,
 * steps: found the Quiet Market, talked to Lark there, found the Lost Steps; the rest are the villagers' arcs (7.3). */
export const AREA_IDS = ["shore", "willow", "ember", "storm", "grotto", "mistmere", "dungeon", "fort", "mines", "archive"];
export const GUARDIAN_IDS = ["tide_leviathan", "silat", "ifrit", "marid", "geode_warden", "nasnas", "mumbler", "static", "blank_page", "stone_witness"]; // (advfoes.js GUARDIANS: each one's `boss`)
/** Whom there are hints about (bosshints.js): them, the Word Collector and the mini bosses (advminiboss.js). */
export const HINT_IDS = [...GUARDIAN_IDS, "word_collector", "alicanto", "dokkaebi", "kui", "dahu", "karkadann", "bluecap", "berberoka", "amphisbaena"];
export const FLAGS = [
  ...AREA_IDS.map((a) => `seen-${a}`), ...AREA_IDS.map((a) => `clear-${a}`), ...GUARDIAN_IDS.map((g) => `guardian-${g}`),
  ...GUARDIAN_IDS.map((g) => `met-${g}`), // (shown this guardian's trick once in words, prototype adv_boss_ideas; from then on the player finds it out)
  "ending-seen", // (the run's ending has been watched: a Skip button from its start, prototype last_ending)
  ...GUARDIAN_IDS.map((g) => `place-${g}`), // (the way into this guardian's own place has been seen whole, prototype adv_boss_places: it can be skipped from then on)
  ...HINT_IDS.flatMap((g) => ["before", "start", "1", "2", "3", "turn", "4", "5", "6", "found", "lost", "lost2", "won"].map((k) => `hint-${g}-${k}`)), // (the hints heard about this guardian, prototype boss_hints: bosshints.js KEYS)
  "collector-1", "collector-3", "collector-10", "market", "lark", "steps",
  "lou-map", "names", "first-flame", "big-bell", "name-jar",
];
const KNOWN = new Set(FLAGS);

/** The flags this game save holds, as a Set (empty when it has none). */
export function flagsOf(game) {
  const list = game && Array.isArray(game.advFlags) ? game.advFlags : [];
  return new Set(list.filter((f) => KNOWN.has(f)));
}

/** Set a flag in the game save (once; an unknown flag is refused). Returns true when it was new. */
export function setFlag(game, flag) {
  if (!game || !KNOWN.has(flag)) return false;
  const list = Array.isArray(game.advFlags) ? game.advFlags : (game.advFlags = []);
  if (list.includes(flag)) return false;
  list.push(flag);
  return true;
}

// ---------- the run's lines (WORLD-BIBLE 12.2, 12.4, 12.7, 12.9), in English for t() ----------
// Short, plain sentences: they are read in the app's language, in the middle of play. Foes say nothing (decision 17 C):
// these are the places, the road and the Word Collector. Every list is picked from with `pick` so a line can vary.

/** One of `list`, by a number (a run's seed, a count): the same number gives the same line. */
export const pick = (list, n = 0) => list[((Math.floor(Number(n) || 0) % list.length) + list.length) % list.length];

/** Each area's line when you walk into it: its story in a few words, never a foe's. */
export const AREA_LINES = {
  shore: "The coast the light can't reach.",
  willow: "The garden nobody tends.",
  ember: "The fires that lost their rhythm.",
  storm: "The watch with no one to call it.",
  grotto: "The dark under the hill.",
  mistmere: "Where the wisps lost their places.",
  dungeon: "The names under the road.",
  fort: "The Collector's stronghold.",
  mines: "The mines that echo the wrong thing.",
  archive: "Mind the shelves. Everything here is kept.",
  market: "Lanterns in the fog. Someone is singing.",
  steps: "The road beyond the Overlook. Wisps sit on every step.",
  wells: "The city they came looking for.",
  pass: "The road the fog came down.",
};
export const areaLine = (area) => AREA_LINES[area] || "";

export const START_LINES = [
  "The fog is thin tonight. The road is open.",
  "Your team is ready. The fog is waiting.",
  "Bix lights a lantern for you. Go, and come back.",
];
export const WAYSTONE_LINES = [
  "The Waystone says its name again.",
  "The stone remembers. Two roads wake.",
  "Real words, said aloud: the fog lets go of the stone.",
];
export const DOOR_LINES = {
  two: "Two roads remember their names. Choose one.",
  fogged: "This road's name is still under fog.",
};
export const CLEARED_LINE = "The fog draws back. The road goes on.";
export const SAVED_LINE = "The Waystone will remember where you stopped.";
export const LOST_LINES = {
  head: "The fog closes behind you. Your creatures are safe at home.",
  after: ["The words you said tonight are still yours.", "The fog keeps the road. It can't keep what you learned."],
};
export const WON_LINES = { head: "A jar breaks. A word flies home to the village.", after: "He is gone again, but one word is free." };
export const SHRINE_LINES = { at: "The shrine's water still runs clear. Wash one fog-touched thing.", done: "The fog lets go of it." };

/** A run's first line, its Waystone line, and how it ended: {head, after} (`won`: the Word Collector beaten). */
export const startLine = (seed = 0) => pick(START_LINES, seed);
export const wayLine = (n = 0) => pick(WAYSTONE_LINES, n);
export function endLine({ won = false, seed = 0 } = {}) {
  return won ? { ...WON_LINES } : { head: LOST_LINES.head, after: pick(LOST_LINES.after, seed) };
}

// ---------- the Word Collector (WORLD-BIBLE 12.1-12.2) ----------
export const COLLECTOR = {
  first: "A traveller, in my house? Mind the shelves. Everything here is kept.",
  byKnown: [ // (how many of the 3,000 words the player knows: the Glyph's count)
    [0, "Careless. You will lose them. Everyone does."],
    [500, "You keep them in your head? Heads forget. Jars don't."],
    [1500, "So many. And still you say them every day. Why?"],
    [3000, "They are not asleep in you at all. ...How?"],
  ],
  wins3: "You again. You still say them out loud, I see.",
  wins10: "Ten times. I have stopped counting jars and started counting you.",
  twoThirds: "Every jar you break, I fill again. I have ink. I have time.",
  oneThird: "Stop! That one was a lullaby. Do you know how rare...?",
  oneThirdLate: "That label... the fog has eaten it. What was in that jar?",
  jar: ["No!", "Careful. It is very old.", "That was mine to keep.", "Put it down."],
  escape: "Words always find their way home... but I collect faster.",
  escape3: "Fly home, then, little word. I will find another.",
  escape10: "Ten words, said again. I don't understand you. I will.",
  wonOver: "Rest. I will keep your words safe for you.",
  deeper: "Deeper? The fog is hungrier down there. Even I don't go.",
};

/**
 * What the Word Collector says. `when`: "appear", "twoThirds", "oneThird", "jar", "escape", "wonOver" (the player's
 * team fainted in the Archive) or "deeper" (a loop). `known`: words the player knows; `wins`: times he has been
 * beaten before this fight (the Item book's wins); `n`: a number to vary the jar line.
 */
export function collectorLine(when, { known = 0, wins = 0, n = 0 } = {}) {
  const C = COLLECTOR;
  switch (when) {
    case "appear": {
      if (wins >= 10) return C.wins10;
      if (wins >= 3) return C.wins3;
      if (wins === 0 && known < 500) return C.first;
      let line = C.byKnown[0][1];
      for (const [at, l] of C.byKnown) if (known >= at) line = l;
      return line;
    }
    case "twoThirds": return C.twoThirds;
    case "oneThird": return wins >= 3 ? C.oneThirdLate : C.oneThird;
    case "jar": return pick(C.jar, n);
    case "escape": return wins >= 10 ? C.escape10 : wins >= 3 ? C.escape3 : C.escape;
    case "wonOver": return C.wonOver;
    case "deeper": return C.deeper;
    default: return "";
  }
}

/** The flags a moment in a run sets (for the engine: call setFlag with each). */
export function flagsFor(event, id = "") {
  switch (event) {
    case "enter": return AREA_IDS.includes(id) ? [`seen-${id}`] : id === "market" ? ["market"] : id === "steps" ? ["steps"] : [];
    case "waystone": return AREA_IDS.includes(id) ? [`clear-${id}`] : [];
    case "guardian": return GUARDIAN_IDS.includes(id) ? [`guardian-${id}`] : [];
    case "place": return GUARDIAN_IDS.includes(id) ? [`place-${id}`] : [];
    case "met": return GUARDIAN_IDS.includes(id) ? [`met-${id}`] : [];
    case "collector": { const w = Math.floor(Number(id) || 0); return ["collector-1", "collector-3", "collector-10"].filter((f) => w >= Number(f.split("-")[1])); }
    case "lark": return ["lark"];
    default: return [];
  }
}
