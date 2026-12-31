// Everything the creature game is made of, as data: body plans, parts, colours, sockets, and the
// list of art files. The renderer and the rules read this; new content is added here, not in code.
//
// Art lives in web/game-art/. Every file listed by artFiles() must exist. The creature parts are
// drawn by hand in Aseprite (sources in game/art-src/, rules in game/CREATURE_DESIGN.md); art is
// replaced file for file, same name and size. See game/ASSET_LIST.md for the artist's brief.

import { BEASTS } from "./beasts.js";
import { NEW_LOOKS } from "./beasts_new.js";
import { newDir, newLook, noShirt } from "./creatureart.js";
import { PROPS as ARENA_PROPS, TERRAIN as ARENA_GROUND, terrainArtFiles as arenaArtFiles } from "./battlemap.js";
import { FISH, FISH_ART, REMADE_FISH, RODS } from "./fishdata.js";
import { feature } from "../prototype.js";

/** A line's words as they stand now: with one streak (prototype "one_streak", the owner, 2026-11-29: no daily minutes
 * goal; finishing the day's flashcards is what counts) its `one` wording where it has one, else its own. `key`: "text"
 * or "name". */
export const said = (x, key = "text") => (x && feature("one_streak") && x.one && x.one[key]) || (x && x[key]) || "";

// ---------- colours ----------
// Parts are drawn in these exact "key" colours; the app swaps them for each creature's own.
export const KEY = {
  primary: ["#8fd3ff", "#4aa3e8", "#2f6fb8", "#1f4780"], // highlight, base, shade, and the body's outline
  secondary: ["#fff1c9", "#f5cf7a", "#d49a3f"],          // belly and markings
  accent: ["#ff7a9c", "#d6456e"],                        // tips, gems, type feature
  pattern: "#ff00ff",                                    // pattern tiles only
  outline: "#1b1420",                                    // never swapped: pupils, eyelids, mouths, noses
};

// Element types. Each gives a family of body colours; the seed picks within the family.
export const TYPES = {
  ember: { name: "Ember", hues: [8, 28], accent: 48 },
  tide: { name: "Tide", hues: [195, 225], accent: 170 },
  grove: { name: "Grove", hues: [95, 145], accent: 55 },
  spark: { name: "Spark", hues: [45, 58], accent: 275 },
  stone: { name: "Stone", hues: [20, 40], accent: 190, dull: true },
  dusk: { name: "Dusk", hues: [255, 300], accent: 330 },
};
export const TYPE_IDS = Object.keys(TYPES);

// ---------- bodies ----------
// Growth changes proportions, not just size: the head is one size for life while the torso and
// limbs grow, so a hatchling is mostly head. Creatures stay young and cute: there is no adult size.
export const SIZES = {
  s: { torso: [20, 16], neck: [12, 3], tail: [2, 10], back: [8, 2], arm: [13, 9], legF: [13, 15], legB: [6, 15], leg: [6, 5], armSize: [5, 6], wing: [10, 8] },
  m: { torso: [28, 24], neck: [18, 4], tail: [2, 15], back: [11, 3], arm: [19, 13], legF: [19, 23], legB: [8, 23], leg: [6, 8], armSize: [6, 9], wing: [14, 12] },
};
export const HEAD = { size: [32, 28], neck: [13, 26], eye: [19, 14], mouth: [22, 21], earB: [8, 6], earF: [19, 5], horn: [14, 3], hat: [14, 4], face: [19, 14] };
export const PART = {
  eyes: { size: [16, 8], anchor: [8, 4] },
  eyesBig: { size: [20, 10], anchor: [10, 5] }, // hatchlings only: eyes shrink relative to the face as it grows
  mouth: { size: [8, 6], anchor: [4, 3] },
  ear: { size: [12, 14], anchor: [6, 13] },
  horn: { size: [12, 12], anchor: [6, 11] },
  tail: { size: [16, 16], anchor: [15, 8] },
  back: { size: [16, 16], anchor: [8, 15] },
  pattern: { size: [16, 16] },
};

// The creatures themselves: three to each element (an original, a cyberpunk and a fantasy one), each a
// finished drawing cut into layers the game animates (beasts.js, made by tools/game_art/beasts.py from
// game/art-src-16bit/creatures/<id>/rig.json). A creature's seed picks which of its element's three it is.
export { BEASTS };
export const beastById = (id) => BEASTS.find((b) => b.id === id) || BEASTS[0];
export const beastsOf = (type) => BEASTS.filter((b) => b.type === type);
/** The art files a look has (a creature, or its `young` hatchling look): a strip per animation (idle, walk, and fly
 * for the winged: tools/game_art/anim.py), its frames on top and their eyelids below, and for one that can wear a
 * shirt, where the shirt goes in each frame. Each with its size: [name, [w, h]]. */
export const beastLayers = (look) => {
  const [cw, ch] = look.anims.cell;
  const names = Object.keys(look.anims).filter((k) => k !== "cell");
  return [...names.map((n) => [n, [cw * look.anims[n].frames, ch * 2]]),
    ...(look.marks ? names.map((n) => [`${n}_skin`, [cw * look.anims[n].frames, ch * 6]]) : []), // (what a skin is painted by: skins.js)
    ...(look.cuts ? names.map((n) => [`${n}_cuts`, [cw * look.anims[n].frames, ch]]) : []),
    ...(look.shirt ? names.map((n) => [`${n}_shirt`, [cw * look.anims[n].frames, ch]]) : []),
    ...(look.shirt && look.marks ? names.map((n) => [`${n}_fit_shirt`, [cw * look.anims[n].frames, ch * 3]]) : [])]; // (a new look's shirt, cut to fit: shirtfit.js)
};

// Body plans: they set a creature's battle stats and one move. (`legs`/`arms`/`wings`/`hover` were for the
// old part-built creatures; the drawings now carry their own limbs.)
export const SPECIES = {
  blob: { name: "Blob", legs: false, arms: false, wings: false },
  biped: { name: "Biped", legs: true, arms: true, wings: false },
  quad: { name: "Quad", legs: true, arms: false, wings: false },
  floater: { name: "Floater", legs: false, arms: false, wings: true, hover: 5 },
};
export const SPECIES_IDS = Object.keys(SPECIES);

// What the owner's study habits feed. Values run 0..1 and only ever describe, never add power.
export const TRAITS = ["listener", "reader", "collector", "curious"];

// Part libraries. `weight_by` biases the seeded pick by the creature's traits or tags.
export const EARS = [
  { id: "round" }, { id: "point", weight_by: { curious: 1.5 } }, { id: "long", weight_by: { listener: 2 } },
  { id: "floppy" }, { id: "fin" }, { id: "leaf" }, { id: "tuft", weight_by: { reader: 1.5 } }, { id: "none" },
];
export const TAILS = [
  { id: "nub" }, { id: "curl" }, { id: "fluff" }, { id: "spike" }, { id: "fish" }, { id: "leaf" },
  { id: "bolt", weight_by: { curious: 1.5 } }, { id: "none" },
];
export const HORNS = [{ id: "none", weight: 3 }, { id: "nub" }, { id: "pair" }, { id: "antenna", weight_by: { listener: 2 } }, { id: "crest" }, { id: "gem", weight_by: { collector: 2 } }];
export const BACKS = [{ id: "none", weight: 4 }, { id: "spikes" }, { id: "shell" }, { id: "fin" }, { id: "sprout" }, { id: "flame" }];
export const EYES = ["dot", "round", "oval", "sleepy", "star", "wide"];
export const EXPRESSIONS = ["open", "blink", "happy", "sad", "sleepy"];
export const MOUTHS = ["neutral", "smile", "open", "eat", "sad", "sleep"];
export const PATTERNS = [{ id: "none", weight: 3 }, { id: "spots" }, { id: "stripes" }, { id: "patch" }, { id: "speckle" }, { id: "rings" }];

// Stages by growth (0..1). The egg hatches into the smallest body. Creatures never grow past
// juvenile (the owner's choice: they stay cute). At GROWN a creature is fully grown, which pays
// once (rules.FULLY_GROWN_COINS and a new egg) and lets it be released in the garden.
export const STAGES = [
  { id: "egg", from: 0 },
  { id: "hatchling", from: 0.04, size: "s" },
  { id: "juvenile", from: 0.3, size: "m" },
];
export const GROWN = 0.7;

// ---------- things to own ----------
// Cosmetics only: nothing here makes a creature stronger. `requires` lists tags the owner must
// have earned for the item to turn up in the shop; `weight_by` makes it turn up more often for
// creatures with those traits or owners with those tags.
export const SLOTS = {
  hat: { name: "Hats", size: [20, 14], anchor: [10, 13] },    // bottom-centre sits on the head's hat socket
  face: { name: "Face", size: [16, 8], anchor: [8, 4] },      // centred over the eyes
  neck: { name: "Neckwear", size: [16, 10], anchor: [8, 1] }, // hangs from the neck socket
  held: { name: "Held", size: [12, 12], anchor: [6, 11] },    // bottom-centre is the hand, in front of the body
  back: { name: "Back", size: [20, 20], anchor: [14, 19] },   // behind the body, resting on the back socket
  shirt: { name: "Shirts", size: [16, 16] },                  // a tiling pattern, cut to the torso's shape
};
// Where each body plan holds things: in front of the chest (or at the end of the arm), by body size.
export const HANDS = {
  blob: { s: [18, 12], m: [26, 18] },
  quad: { s: [18, 11], m: [26, 16] },
  floater: { s: [17, 11], m: [24, 16] },
  biped: { s: [15, 13], m: [21, 20] },
};
// Each entry: [id, name, price, extra]. `extra` may hold:
//   requires   tags the owner must have earned for it to appear in the shop
//   weight_by  traits or tags that make it appear more often
//   shift      [dx, dy] to move it from its socket on every body size (e.g. headphones sit lower than a hat)
//   offset     {s: [dx, dy], m: [dx, dy]} to nudge it on one body size
const WEARABLES = {
  hat: [
    ["cap", "Cap", 15], ["beanie", "Beanie", 15], ["straw", "Straw hat", 20], ["flower", "Flower crown", 25, { weight_by: { collector: 1.5 } }],
    ["bow", "Bow", 20], ["headphones", "Headphones", 30, { weight_by: { listener: 3 }, shift: [0, 7] }],
    ["wizard", "Wizard hat", 45, { requires: ["night_owl"] }], ["crown", "Crown", 80, { requires: ["streak_7"] }],
    ["top_hat", "Top hat", 35], ["party_hat", "Party hat", 15], ["beret", "Beret", 20, { weight_by: { reader: 1.5 } }], ["chef_hat", "Chef's hat", 25],
    ["cowboy", "Cowboy hat", 30], ["helmet", "Explorer helmet", 30, { weight_by: { curious: 2 } }], ["pirate", "Pirate hat", 40],
    ["graduation", "Graduation cap", 50, { weight_by: { reader: 2, collector: 2 } }], ["visor", "Sun visor", 15], ["propeller", "Propeller cap", 25, { weight_by: { curious: 2 } }],
    ["halo", "Halo", 60, { requires: ["flawless"] }], ["leaf_crown", "Leaf crown", 25], ["antlers", "Antlers", 35], ["tiara", "Tiara", 55],
    ["bucket_hat", "Bucket hat", 20], ["earmuffs", "Earmuffs", 20, { shift: [0, 7], weight_by: { listener: 1.5 } }], ["mushroom_cap", "Mushroom cap", 30],
    ["viking", "Viking helmet", 45, { requires: ["comeback"] }], ["astronaut", "Space helmet", 70, { weight_by: { curious: 2 }, shift: [0, 9] }],
    ["bunny_ears", "Bunny ears", 25], ["cat_ears", "Cat ears", 25], ["jester", "Jester hat", 35], ["night_cap", "Night cap", 20, { weight_by: { night_owl: 3 } }],
    // (2026-11-09, the owner: "make a ton more items ... fun/whimsical")
    ["frog", "Frog friend", 30], ["rubber_duck", "Rubber duck", 20], ["snail", "Snail friend", 25], ["teapot", "Teapot", 30, { weight_by: { reader: 1.5 } }],
    ["traffic_cone", "Traffic cone", 15], ["cupcake", "Cupcake hat", 25], ["toast", "Slice of toast", 15, { weight_by: { early_bird: 2 } }],
    ["storm_cloud", "Little rain cloud", 35, { weight_by: { night_owl: 1.5 } }], ["octopus", "Octopus hug", 40], ["fishbowl", "Fishbowl", 45, { weight_by: { curious: 2 } }],
    ["bookworm", "Bookworm", 60, { prize: "papercut" }],
  ],
  face: [
    ["round_glasses", "Round glasses", 20, { weight_by: { reader: 3 } }], ["shades", "Shades", 25], ["monocle", "Monocle", 35, { weight_by: { reader: 1.5 } }],
    ["star_glasses", "Star glasses", 40, { weight_by: { curious: 2 } }], ["mask", "Mask", 30, { requires: ["night_owl"] }],
    ["heart_glasses", "Heart glasses", 30], ["goggles", "Goggles", 30, { weight_by: { curious: 2 } }], ["eye_patch", "Eye patch", 25],
    ["glasses_3d", "3D glasses", 25], ["reading_glasses", "Reading glasses", 20, { weight_by: { reader: 3 } }], ["snorkel", "Snorkel mask", 35],
    ["clown_nose", "Clown nose", 15], ["mustache", "Mustache", 20, { shift: [2, 5] }], ["blush", "Rosy cheeks", 10], ["sleep_mask", "Sleep mask", 20, { weight_by: { night_owl: 3 } }],
    ["pixel_shades", "Pixel shades", 45, { requires: ["flawless"] }], ["whiskers", "Whiskers", 15, { shift: [2, 4] }], ["bandage", "Bandage", 15, { requires: ["comeback"] }],
    ["neon_visor", "Neon visor", 40, { weight_by: { night_owl: 2 } }], ["disguise", "Disguise glasses", 20], ["spiral_glasses", "Hypno glasses", 25, { weight_by: { curious: 1.5 } }],
    ["masquerade", "Masquerade mask", 35], ["bubble_gum", "Bubble gum", 15, { shift: [2, 4] }],
  ],
  neck: [
    ["scarf", "Scarf", 15], ["bowtie", "Bow tie", 20], ["bell", "Bell", 20], ["gold_chain", "Gold chain", 50, { weight_by: { collector: 2 } }],
    ["spiked_collar", "Spiked collar", 35, { requires: ["night_owl"] }], ["medal", "Medal", 60, { requires: ["streak_7"] }],
    ["necktie", "Necktie", 20], ["pearls", "Pearl necklace", 45], ["locket", "Locket", 35, { weight_by: { collector: 2 } }], ["lei", "Flower lei", 25],
    ["bandana", "Bandana", 15], ["ruff", "Ruff collar", 40, { weight_by: { reader: 2 } }], ["whistle", "Whistle", 20, { weight_by: { listener: 2 } }],
    ["key_necklace", "Key necklace", 30, { weight_by: { collector: 2 } }], ["shell_necklace", "Shell necklace", 25], ["feather_boa", "Feather boa", 40],
    ["ribbon", "Ribbon", 15], ["dog_tag", "Name tag", 20], ["amulet", "Amulet", 55, { requires: ["comeback"] }], ["compass", "Compass", 35, { weight_by: { curious: 2 } }],
    ["fairy_lights", "Fairy lights", 30], ["bib", "Lobster bib", 15], ["life_ring", "Life ring", 20], ["daisy_chain", "Daisy chain", 20, { weight_by: { collector: 1.5 } }],
    ["onair_pass", "On-air pass", 60, { prize: "chorus" }],
  ],
  held: [
    ["book", "Book", 20, { weight_by: { reader: 3 } }], ["lantern", "Lantern", 25], ["flag", "Flag", 15], ["balloon", "Balloon", 15],
    ["microphone", "Microphone", 30, { weight_by: { listener: 3 } }], ["quill", "Quill", 30, { weight_by: { collector: 2 } }],
    ["umbrella", "Umbrella", 25], ["wooden_sword", "Wooden sword", 30, { requires: ["comeback"] }], ["wand", "Wand", 40, { requires: ["night_owl"] }],
    ["bouquet", "Bouquet", 20], ["ice_cream", "Ice cream", 15], ["coffee", "Coffee cup", 15, { weight_by: { early_bird: 3 } }], ["tea", "Tea cup", 15, { weight_by: { reader: 1.5 } }],
    ["pencil", "Pencil", 15, { weight_by: { collector: 2 } }], ["paintbrush", "Paintbrush", 20], ["fishing_rod", "Fishing rod", 30],
    ["magnifier", "Magnifying glass", 30, { weight_by: { curious: 3 } }], ["torch", "Torch", 25], ["kite", "Kite", 25], ["shield", "Shield", 40, { requires: ["flawless"] }],
    ["teddy", "Teddy", 30], ["trophy", "Trophy", 90, { requires: ["streak_7"] }],
    ["rubber_chicken", "Rubber chicken", 20], ["baguette", "Baguette", 15], ["bubble_wand", "Bubble wand", 25], ["cactus", "Tiny cactus", 20, { weight_by: { collector: 1.5 } }],
    ["snow_globe", "Snow globe", 35], ["glow_stick", "Glow stick", 15, { weight_by: { night_owl: 2 } }], ["lollipop", "Swirl lollipop", 15],
    // the colourings' prizes (never sold: each comes with its colouring, rules.featUp)
    ["word_jar", "Word jar", 60, { prize: "glyph" }], ["card_fan", "Card fan", 60, { prize: "holo" }], ["popcorn", "Popcorn", 60, { prize: "broadcast" }],
    ["boombox", "Boombox", 60, { prize: "synth" }],
  ],
  back: [
    ["cape_red", "Red cape", 40], ["cape_star", "Star cape", 60, { requires: ["night_owl"] }], ["backpack", "Backpack", 30, { weight_by: { curious: 2 } }],
    ["school_bag", "Satchel", 30, { weight_by: { reader: 2 } }], ["angel_wings", "Feather wings", 70, { requires: ["flawless"], wings: true }], ["bat_wings", "Bat wings", 55, { weight_by: { night_owl: 3 }, wings: true }],
    ["butterfly_wings", "Butterfly wings", 55, { wings: true }], ["jetpack", "Jetpack", 80, { weight_by: { curious: 2 } }], ["turtle_shell", "Turtle shell", 45],
    ["quiver", "Quiver", 35], ["balloons", "Bunch of balloons", 30], ["leaf_cloak", "Leaf cloak", 40],
    ["snail_shell", "Snail shell", 40], ["cardboard_rocket", "Cardboard rocket", 45, { weight_by: { curious: 2 } }],
    ["paper_wings", "Paper wings", 50, { wings: true, weight_by: { reader: 2 } }], ["neon_wings", "Neon wings", 70, { wings: true, weight_by: { night_owl: 2 } }],
    ["bindle", "Bindle", 20], ["raid_banner", "Raid banner", 60, { prize: "molten" }],
  ],
  shirt: [
    ["striped", "Striped shirt", 20], ["plain", "Plain shirt", 15], ["dotted", "Dotted shirt", 20], ["checked", "Checked shirt", 25], ["star", "Star shirt", 30],
    ["hearts", "Hearts shirt", 25], ["zigzag", "Zigzag sweater", 25], ["floral", "Floral shirt", 30], ["galaxy", "Galaxy shirt", 45, { weight_by: { night_owl: 2, curious: 2 } }],
    ["argyle", "Argyle sweater", 35, { weight_by: { reader: 2 } }],
    // Every shirt is an all-over pattern that reads the same whichever way the body lies (most creatures are four-legged
    // and lie along the ground): no stripes or rows (the owner, 2026-11-09; Striped and Zigzag were redrawn so).
    ["camo", "Camo shirt", 25], ["leopard", "Leopard print", 30], ["cherries", "Cherry print", 25], ["confetti", "Confetti shirt", 25],
    ["sprinkles", "Sprinkles shirt", 25], ["honeycomb", "Honeycomb shirt", 30, { weight_by: { collector: 1.5 } }], ["cow", "Cow spots", 25],
    ["circuit", "Circuit shirt", 35, { weight_by: { curious: 2 } }],
  ],
};
// What can be worn goes by slot, so new creatures and new things follow it (the owner: "eggs have hats and back items
// and creatures with wings can't be given back items. So when I add new creatures and items this rule holds"):
// - a creature drawn with wings of its own ("wings": true in its rig.json, `wings` in beasts.js) wears nothing on its
//   back;
// - an egg wears a hat and anything on its back, whatever will hatch.
// (The wings among the back items are marked `wings: true` above: an egg wears them as a pair, render.dressEgg.)
/** Can a creature of kind `beastId` (beasts.js) wear item `it`? Everything, except on its back when it has wings. */
// (Its new look, prototype "creatures_new_art", may have lost its wings.)
export const canWear = (beastId, it) => !(it && it.slot === "back" && BEASTS.some((b) => b.id === beastId && (newLook(b.id) || b).wings))
  && !(it && it.slot === "shirt" && noShirt(beastId)); // (and no shirt on one with no place for it: Amabie)
/** Has kind `beastId` wings only in its new look? What it wore on its back before then stays saved (rules.normalize). */
export const grewWings = (beastId) => !!(newLook(beastId) || {}).wings && !BEASTS.some((b) => b.id === beastId && b.wings);
/** Can an egg wear item `it`? A hat and anything on the back (the owner: "because that's funny"). */
export const eggCanWear = (it) => !!it && (it.slot === "hat" || it.slot === "back");
export const ITEMS = Object.entries(WEARABLES).flatMap(([slot, list]) =>
  list.map(([id, name, price, extra = {}]) => ({ id: `${slot}/${id}`, slot, name, price, ...extra })));
/** The thing to wear that comes with colouring `variant` (an item with `prize: variant`; never sold), or null. */
export const prizeOf = (variant) => (variant && ITEMS.find((it) => it.prize === variant)) || null;
// Decorations stand in the habitat. `size` is the sprite's square size in pixels.
const decor = (id, name, price, size, extra = {}) => ({ id: `decor/${id}`, slot: "decor", name, price, size, ...extra });
export const DECOR = [
  decor("flower_red", "Red flowers", 8, 16), decor("flower_blue", "Blue flowers", 8, 16), decor("mushroom", "Mushroom", 10, 16),
  decor("rock_small", "Small rock", 6, 16), decor("grass_tuft", "Tall grass", 5, 16), decor("lantern_small", "Little lantern", 18, 16),
  decor("shell", "Shell", 12, 16), decor("signpost", "Signpost", 14, 16),
  decor("bush", "Bush", 20, 32), decor("rock_big", "Boulder", 18, 32), decor("nest", "Nest", 30, 32), decor("bed", "Bed", 40, 32),
  decor("food_bowl", "Food bowl", 15, 32), decor("toy_ball", "Toy ball", 15, 32),
  decor("bookshelf", "Bookshelf", 45, 32, { weight_by: { reader: 3 } }), decor("radio", "Radio", 45, 32, { weight_by: { listener: 3 } }),
  decor("pond", "Pond", 50, 32), decor("campfire", "Campfire", 35, 32), decor("tent", "Tent", 55, 32), decor("lamp_post", "Lamp post", 30, 32),
  decor("tree_fruit", "Fruit tree", 70, 48), decor("fountain", "Fountain", 90, 48), decor("arch", "Arch", 80, 48),
  decor("statue", "Statue", 120, 48, { requires: ["streak_7"] }),
  // the festivals' lanterns, one a season (festival.js: filling a festival's order gives that season's; never sold,
  // hand-drawn: game/art-src/festival/plans/seasons_festival.py)
  decor("blossom_lantern", "Blossom lantern", 60, 32, { prize: "festival" }), decor("sun_lantern", "Sun lantern", 60, 32, { prize: "festival" }),
  decor("harvest_lantern", "Harvest lantern", 60, 32, { prize: "festival" }), decor("snow_lantern", "Snow lantern", 60, 32, { prize: "festival" }),
  // the Muffles' story arcs' keepsakes (quests.js: a story's last step gives its own; never sold, hand-drawn in Aseprite:
  // game/art-src/quest-decor/)
  decor("festival_loaf", "Pip's festival loaf", 60, 32, { prize: "quest" }), decor("story_jar", "Tuck's story jar", 60, 32, { prize: "quest" }),
  decor("carved_boat", "Nell's carved boat", 60, 32, { prize: "quest" }),
];
export const CATALOG = [...ITEMS, ...DECOR];
export const itemById = (id) => CATALOG.find((x) => x.id === id) || null;

// Tags are earned by how and when the owner studies, and unlock things in the shop.
export const TAGS = {
  night_owl: "Night owl: studied after 10 at night",
  early_bird: "Early bird: studied before 7 in the morning",
  streak_7: "Seven days in a row",
  flawless: "Flawless: won a battle without one wrong answer",
  comeback: "Comeback: won a battle from the brink",
};

// ---------- special forms ----------
// A juvenile can take a variant, a special colouring earned in ways other than plain growth:
// by the company it keeps, by where and when its owner studies, or by a feat in battle. A variant
// changes colours and features of the same animal; it never adds power.
export const VARIANTS = {
  twin: { name: "Twin", how: "Raise it alongside a hatched creature of another element", blurb: "takes on its companion's colours" },
  nocturne: { name: "Nocturne", how: "Study after 10 at night", needs: "night_owl", blurb: "a night form with a moonlit glow" },
  champion: { name: "Champion", how: "Win a battle from the brink, or without a single wrong answer", needs: ["comeback", "flawless"], blurb: "crested and gold-marked" },
  // Earned by a feat done while the creature is the main one, the one out in the habitat (FEATS below; counted in
  // its genome's `feats`, rules.featUp). Each is drawn quite differently, not just in other colours (forms.js).
  glyph: { name: "Glyph", feat: "words", how: "Save 200 words to your vocab with it as your main creature", blurb: "glowing letters written all over it" },
  synth: { name: "Synthwave", feat: "listen", how: "Listen for 10 hours with it as your main creature", blurb: "a neon sunset that ripples to the beat" },
  holo: { name: "Holofoil", feat: "cards", how: "Review 1000 cards with it as your main creature", blurb: "the rainbow shine of a rare foil card" },
  papercut: { name: "Storybook", feat: "book", how: "Read a whole book with it as your main creature", blurb: "cut out of the pages of a storybook" },
  broadcast: { name: "Broadcast", feat: "netflix", how: "Watch 10 Netflix episodes to the end with it as your main creature", blurb: "flickering in from a late-night TV" },
  molten: { name: "Raidforged", feat: "raid", how: "Beat a raid boss with your guild with it as your main creature", blurb: "obsidian and magma, forged in a raid" },
  chorus: { name: "Chorus", feat: "podcast", how: "Listen to 10 podcast episodes to the end with it as your main creature", blurb: "trailed by echoes of every voice it heard" },
  // The Collector's skins (prototype adv_collector_skins; game/ADVENTURE-COLLECTOR-LOOK.md): won by beating the Word
  // Collector in Adventure, the first chosen, later ones given; any creature may wear a won one, like Nocturne (the
  // owner, 2026-12-13, S1 A). Held as the tag `needs`; as many may be held as wins, up to all five (rules.skinsOwed).
  // `drawn` once forms.js draws its look and its icon exists: until then it isn't listed, chosen or given (a win waits
  // for it), and a creature already wearing it keeps its usual colours.
  inkbound: { name: "Inkbound", collector: true, needs: "skin_inkbound", how: "Beat the Word Collector in Adventure", blurb: "ink-black, with the letters of your language drifting off it like sparks" },
  jarlight: { name: "Jarlight", collector: true, needs: "skin_jarlight", how: "Beat the Word Collector in Adventure", blurb: "glassy, with a freed word's glow pulsing slowly inside" },
  unwritten: { name: "Unwritten", collector: true, needs: "skin_unwritten", how: "Beat the Word Collector in Adventure", blurb: "page-white, with gold letters writing themselves across it" },
  fogwalker: { name: "Fogwalker", collector: true, needs: "skin_fogwalker", how: "Beat the Word Collector in Adventure", blurb: "violet mist trailing every step, its eyes glowing teal" },
  sealed: { name: "Collector's seal", collector: true, needs: "skin_sealed", how: "Beat the Word Collector in Adventure", blurb: "marked with the Archive's wax seal: a run won" },
};
// The feats, each counted per creature while it is the main one: `goal` is how many it takes (listening is counted
// in seconds, shown in hours: `per`), `unit` names them on the locked colouring ("143 / 200 words").
//   words    words saved to vocab (rules.earn "save")
//   listen   seconds of listening that count toward the daily goal (rules.earn "study" listen: never YouTube's)
//   cards    cards answered in the review (rules.earn "review")
//   book     books read to the end for real, mostly with it out (rules.readPage)
//   netflix  Netflix episodes watched to near the end without skipping (rules.finishedEpisode)
//   raid     guild raid bosses beaten (rules.claimRaid)
//   podcast  podcast episodes listened to near the end without skipping (rules.finishedEpisode)
export const FEATS = {
  words: { goal: 200, unit: "words" },
  listen: { goal: 36000, per: 3600, unit: "hours" },
  cards: { goal: 1000, unit: "cards" },
  book: { goal: 1, unit: "book" },
  netflix: { goal: 10, unit: "episodes" },
  raid: { goal: 1, unit: "raid boss" },
  podcast: { goal: 10, unit: "episodes" },
};
/** The colouring a feat earns (a VARIANTS id), or null. */
export const featVariant = (kind) => Object.keys(VARIANTS).find((id) => VARIANTS[id].feat === kind) || null;

// ---------- battles ----------
// Battles are won by reviewing your own vocab, not by the size of your numbers: every creature
// fights at the same level whatever its age. What studying adds is choice: more creatures, more
// moves, more looks.
// The type chart, like Pokemon's: each element hits two others hard (`strong`), two softly (`weak`, its
// own element is always one of them) and the last two normally. It is balanced both ways: every element
// is also hit hard by exactly two others and shrugs off exactly two, and no two elements are both strong
// against each other. A plain move (no element) is normal against everything. The numbers are gentler
// than Pokemon's x2 / x0.5 because a creature can't be swapped out at will: the next one only steps in
// when one faints.
export const STRONG = 1.5;
export const WEAK = 0.67;
export const TYPE_CHART = {
  ember: { strong: ["grove", "dusk"], weak: ["ember", "tide"] },  // burns plants, lights up the dark; water puts it out
  tide: { strong: ["ember", "stone"], weak: ["tide", "grove"] },  // puts out fire, wears rock away; plants drink it up
  grove: { strong: ["tide", "spark"], weak: ["grove", "ember"] }, // soaks up water, tangles sparks; fire burns it
  spark: { strong: ["tide", "dusk"], weak: ["spark", "stone"] },  // water carries it, light ends the dark; earth grounds it
  stone: { strong: ["ember", "spark"], weak: ["stone", "dusk"] }, // smothers fire, grounds lightning; shadow slips through it
  dusk: { strong: ["grove", "stone"], weak: ["dusk", "spark"] },  // plants wilt in the dark, shadows crack stone; light fades it
};
/** How hard a move of element `attack` hits a creature of element `defend`: STRONG, WEAK or 1. */
export function matchup(attack, defend) {
  const row = typeof attack === "string" && Object.prototype.hasOwnProperty.call(TYPE_CHART, attack) ? TYPE_CHART[attack] : null;
  if (!row || !defend) return 1;
  return row.strong.includes(defend) ? STRONG : row.weak.includes(defend) ? WEAK : 1;
}
/** The other side of the chart, for showing a creature's element: what hits it hard and what it shrugs off. */
export function defenceOf(type) {
  const ids = Object.keys(TYPE_CHART);
  return { weakTo: ids.filter((a) => TYPE_CHART[a].strong.includes(type)), resists: ids.filter((a) => TYPE_CHART[a].weak.includes(type)) };
}
// Every body plan has the same total; they differ in where it sits.
export const BASE_STATS = {
  blob: { hp: 120, atk: 20, def: 21, spd: 16 },
  biped: { hp: 100, atk: 23, def: 18, spd: 20 },
  quad: { hp: 105, atk: 20, def: 23, spd: 17 },
  floater: { hp: 90, atk: 21, def: 18, spd: 24 },
};
// Battles happen on a small grid (battle.js): each side stands in its own 3x3 half, moves up to
// two squares a turn, and a timeline decides who acts next (faster creatures act more often).
// Every move has a style, which says what it is for, and an aim, which says where it lands:
//   line    the attacker's row, all the way across     (dodge: change row)
//   column  one column of the other half, every row; from your back column it reaches their back column
//   burst   the front two columns, the attacker's row and the rows either side (dodge: the back column)
//   homing  always finds its target, but hits softer
//   self    the user itself (guards, power-ups, heals)
// `wait` makes the user's next turn come sooner (<1) or later; `cast` is a charge's wind-up, in
// turns; `delay` pushes the target's next turn back, in turns; `price` means it is bought in the
// shop with coins, once, for all of the owner's creatures.
export const MOVE_STYLES = {
  strike: { name: "Strike", text: "Plain damage." },
  quick: { name: "Quick", text: "Weaker, but your next turn comes sooner." },
  guard: { name: "Guard", text: "Blocks part of the next hit." },
  power: { name: "Power-up", text: "Makes your next attacks stronger, or your turns faster." },
  heal: { name: "Heal", text: "Health back (twice a battle)." },
  delay: { name: "Delay", text: "Pushes the other creature's next turn back." },
  interrupt: { name: "Interrupt", text: "Cancels a move that is winding up." },
  charge: { name: "Charge", text: "Huge damage after a wind-up. It aims where you stand when you start, and a hit can cancel it." },
  terrain: { name: "Terrain", text: "Changes the squares of the battlefield." },
};
export const AIMS = {
  line: { name: "Straight line", text: "Your row, all the way across" },
  column: { name: "Column", text: "One column of their side: from your back column, their back column" },
  burst: { name: "Burst", text: "The front two columns of their side, in your row and the rows next to it" },
  homing: { name: "Homing", text: "Always hits" },
  self: { name: "Itself", text: "It works on the creature using it" },
};
/** Where a move lands, for showing: its aim, or for a move that changes the squares, the squares it changes. */
export const aimOf = (m) => (m.kind === "terrain" ? { self: "self", foe: "homing", row: "line" }[m.where] : m.aim);
// Squares with something on them. Each battle lays a few on one side and the same, mirrored, on the other.
export const TERRAIN = {
  grass: { name: "Tall grass", text: "Defence +25% while standing here." },
  high: { name: "High ground", text: "Attacks made from here hit 20% harder." },
  puddle: { name: "Puddle", text: "Slows you down: your turns come later." },
  coals: { name: "Hot coals", text: "Burns a little each turn, but Ember creatures love it: their attacks are stronger here." },
  spring: { name: "Spring", text: "Heals a little each turn." },
};
const KIND = { strike: "attack", quick: "attack", delay: "attack", interrupt: "attack", charge: "attack", guard: "guard", power: "boost", heal: "heal", terrain: "terrain" };
const move = (id, name, style, power, extra = {}) => ({ id, name, style, kind: KIND[style], power, aim: KIND[style] === "attack" ? "line" : "self", ...extra });
// Moves without art of their own show their style's icon (`icon`).
const ICON = { attack: "move_attack", guard: "move_guard", boost: "move_boost", heal: "move_heal", terrain: "move_boost" };
const shop = (id, name, style, power, price, extra = {}) => { const m = move(id, name, style, power, { price, ...extra }); return { icon: ICON[m.kind], ...m }; };
export const MOVES = [
  move("tackle", "Ram", "strike", 40, { from: "all" }),
  move("guard", "Guard", "guard", 50, { from: "all" }),
  // Two per element: the second is learned as a juvenile, and hits a wider area a little softer.
  move("cinder", "Cinder", "strike", 45, { element: "ember" }), move("wildfire", "Wildfire", "strike", 55, { element: "ember", stage: "juvenile", aim: "burst" }),
  move("vine", "Vine Whip", "strike", 45, { element: "grove" }), move("overgrowth", "Overgrowth", "strike", 55, { element: "grove", stage: "juvenile", aim: "burst" }),
  move("pebble", "Pebble Toss", "strike", 45, { element: "stone" }), move("rockslide", "Rockslide", "strike", 55, { element: "stone", stage: "juvenile", aim: "column" }),
  move("zap", "Jolt", "strike", 45, { element: "spark" }), move("thunderclap", "Thunderclap", "strike", 55, { element: "spark", stage: "juvenile", aim: "column" }),
  move("splash", "Splash", "strike", 45, { element: "tide" }), move("riptide", "Riptide", "strike", 55, { element: "tide", stage: "juvenile", aim: "burst" }),
  move("shade", "Shade", "strike", 45, { element: "dusk" }), move("nightfall", "Nightfall", "strike", 55, { element: "dusk", stage: "juvenile", aim: "column" }),
  // One per body plan, learned as a juvenile.
  move("bounce_back", "Bounce Back", "heal", 30, { species: "blob", stage: "juvenile" }),
  move("focus", "Focus", "power", 30, { species: "biped", stage: "juvenile" }),
  move("charge", "Stampede", "charge", 80, { species: "quad", stage: "juvenile", cast: 0.6 }),
  move("tailwind", "Tailwind", "power", 30, { species: "floater", stage: "juvenile", buff: "spd" }),
  // Earned by how you study or fight; any hatched creature can use them.
  move("night_strike", "Night Strike", "strike", 62, { element: "dusk", tag: "night_owl", aim: "column" }),
  move("dawn_ray", "Dawn Ray", "strike", 62, { element: "spark", tag: "early_bird" }),
  move("steady_heart", "Steady Heart", "heal", 34, { tag: "streak_7" }),
  move("second_wind", "Second Wind", "heal", 40, { tag: "comeback" }),
  move("perfect_form", "Perfect Form", "power", 45, { tag: "flawless" }),
  // Bought in the shop with coins (`price`), once for all of the owner's creatures. The first three
  // came with the old adult forms; a creature that had one gave its move to its owner for free.
  { ...move("resonance", "Resonance", "strike", 60, { price: 90, own: true, aim: "burst" }) },
  { ...move("insight", "Insight", "power", 40, { price: 60 }) },
  { ...move("hoard", "Hoard", "heal", 36, { price: 60 }) },
  shop("quick_jab", "Jab", "quick", 28, 40, { wait: 0.5 }),
  shop("pounce", "Pounce", "quick", 34, 55, { wait: 0.6, aim: "column" }),
  shop("seeker", "Tracker", "strike", 32, 60, { aim: "homing" }),
  shop("iron_shell", "Iron Shell", "guard", 75, 60),
  shop("war_cry", "War Cry", "power", 45, 70),
  shop("haste", "Haste", "power", 35, 70, { buff: "spd" }),
  shop("mend", "Mend", "heal", 40, 55),
  shop("trip", "Trip", "delay", 20, 75, { delay: 0.5 }),
  shop("startle", "Startle", "interrupt", 18, 85, { aim: "homing", delay: 0.25 }),
  shop("thunderhead", "Thunderhead", "charge", 100, 110, { cast: 0.8 }),
  shop("meteor", "Meteor", "charge", 115, 130, { cast: 1.2, aim: "burst" }),
  shop("bloom", "Bloom", "terrain", 0, 65, { terrain: "spring", where: "self" }),
  shop("scorch", "Scorch", "terrain", 0, 75, { terrain: "coals", where: "foe" }),
  shop("mudslide", "Mudslide", "terrain", 0, 80, { terrain: "puddle", where: "row" }),
  // More kinds of attack (a prototype, "move_variety": only in the shop while it is on). Each takes its user's own
  // element (`own`), so one move has six looks and counts as that element on the type chart. Their live forms are
  // in LIVE_TUNING below.
  shop("body_slam", "Body Slam", "strike", 50, 70, { own: true, proto: "move_variety" }),
  shop("slash_through", "Slash Through", "strike", 46, 80, { own: true, proto: "move_variety" }),
  shop("grapple_toss", "Grapple Toss", "strike", 52, 95, { own: true, proto: "move_variety" }),
  shop("sky_dive", "Sky Dive", "strike", 60, 100, { own: true, proto: "move_variety" }),
  shop("burrow", "Burrow", "strike", 54, 90, { own: true, proto: "move_variety" }),
  shop("energy_orb", "Energy Orb", "strike", 60, 85, { own: true, proto: "move_variety" }),
  shop("cone_wave", "Cone Wave", "strike", 48, 75, { own: true, proto: "move_variety" }),
  shop("shockwave", "Shockwave", "strike", 44, 80, { own: true, proto: "move_variety" }),
  shop("call_down", "Call Down", "strike", 56, 90, { own: true, proto: "move_variety" }),
  shop("focus_beam", "Focus Beam", "strike", 50, 85, { own: true, proto: "move_variety" }),
  // The rebalanced moves' two jumps (prototype "battle_moves_v2"): up out of reach of shots and beams, then down on the
  // other creature, or an orb thrown from the top of the jump.
  { ...shop("leap", "Leap", "strike", 50, 80, { own: true, proto: "battle_moves_v2" }), icon: null }, // (their own icons: icon/move/<id>.png)
  { ...shop("sky_orb", "Sky Orb", "strike", 50, 90, { own: true, proto: "battle_moves_v2" }), icon: null },
  // Attacks whose user travels a path of its own (prototype "battle_moves_new"; the owner, 2026-12-23: "many of the moves
  // in the battle mode are just like too static and boring"): pathmoves.js runs them. Only in the shop, and only allowed
  // into a battle, while that prototype is on (NEW_MOVE_IDS below).
  shop("blink_strike", "Blink Strike", "strike", 50, 95, { own: true, proto: "battle_moves_new" }),
  shop("boomerang_dash", "Boomerang Dash", "strike", 46, 90, { own: true, proto: "battle_moves_new" }),
  shop("zigzag_rush", "Zigzag", "strike", 48, 85, { own: true, proto: "battle_moves_new" }),
  shop("ring_around", "Ring Around", "strike", 58, 100, { own: true, proto: "battle_moves_new" }),
  shop("slingshot", "Slingshot", "strike", 52, 90, { own: true, proto: "battle_moves_new" }),
  shop("triple_hop", "Triple Hop", "strike", 44, 95, { own: true, proto: "battle_moves_new" }),
];
/** The attacks of prototype "battle_moves_new". A battle between two people uses them only when both devices have the
 * prototype on (rankedlive.js, partylive.js); a team arriving from someone else loses them while it is off (remote.js). */
export const NEW_MOVE_IDS = MOVES.filter((m) => m.proto === "battle_moves_new").map((m) => m.id);
/** A list of move ids without those attacks. */
export const withoutNewMoves = (ids) => ids.filter((id) => !NEW_MOVE_IDS.includes(id));
export const moveById = (id) => MOVES.find((m) => m.id === id) || MOVES[0];
/** The art file of a move's icon (moves bought in the shop may use their style's icon). */
export const moveIcon = (m) => (m.icon ? `icon/${m.icon}` : `icon/move/${m.id}`);
// (a prototype move is only offered while its prototype is on: prototype.js; switching it on needs the app opened again)
export const SHOP_MOVES = MOVES.filter((m) => m.price && (!m.proto || feature(m.proto)));

// ---------- live battles (livebattle.js) ----------
// In live battles the creatures run around an arena, and every move takes a real-time form. Distances
// are world pixels (a tile is 16), times are seconds. A move's form comes from its aim (line -> shot,
// column -> drop, burst -> burst, homing -> homing, self -> self), unless LIVE_TUNING gives it another.
export const LIVE_FORMS = {
  shot: { name: "Shot", text: "Flies straight at the other creature. Step out of its way." },
  homing: { name: "Homing", text: "Follows the other creature. Softer, and hard to shake off." },
  beam: { name: "Beam", text: "A ray along a line, after a short warning. Leave the line." },
  burst: { name: "Burst", text: "Hits all around the user, up close." },
  drop: { name: "Drop", text: "Lands where the other creature stood, after a warning circle. Move off the circle." },
  dash: { name: "Dash", text: "The user rushes at the other creature. Sidestep it." },
  slam: { name: "Slam", text: "The user throws its whole body at the other creature: a heavy knock back and a moment's daze. Sidestep it." },
  slash: { name: "Slash", text: "The user cuts straight through the other creature and out past it. Sidestep it." },
  throw: { name: "Throw", text: "The user rushes in, grabs the other creature and throws it: the landing hurts. Sidestep the rush." },
  skydive: { name: "Sky dive", text: "The user flies up out of reach and crashes down where it aimed. Get out from under the circle." },
  leap: { name: "Leap", text: "The user jumps up, over shots and beams, and lands on the other creature. Get out from under the circle." },
  skyorb: { name: "Sky orb", text: "The user hops up out of reach and throws an orb from the top; it bursts on whatever it meets." },
  burrow: { name: "Burrow", text: "The user digs underground and bursts up where it aimed. Watch the earth moving toward you." },
  orb: { name: "Orb", text: "The user gathers a ball of energy, then sends it slowly forward; it bursts on whatever it meets." },
  boomerang: { name: "Boomerang", text: "The user rushes out through the other creature, swings round and comes back through it. Step off its line, twice." },
  zigzag: { name: "Zigzag", text: "The user rushes in with two sharp turns, following the other creature. Keep moving." },
  orbit: { name: "Ring-around", text: "The user runs a full circle round the other creature, then cuts in. Get away before the circle closes." },
  sling: { name: "Slingshot", text: "The user hops back, then shoots straight through the other creature and far past it. Sidestep it." },
  blink: { name: "Blink", text: "The user vanishes, comes out just behind the other creature and cuts back through it. Watch for the shimmer." },
  hops: { name: "Hops", text: "Three quick hops at the other creature, over shots and beams. Each landing hits what is under it: keep out from under them." },
  cone: { name: "Cone wave", text: "A wave fans out in front of the user. Step out of the cone or out of its reach." },
  ring: { name: "Ring wave", text: "A wave goes out from the user in every direction. Keep your distance." },
  self: { name: "Itself", text: "It works on the creature using it" },
  terrain: { name: "Ground", text: "Changes the ground." },
};
/** What each style does in a live battle (MOVE_STYLES' texts are about turns). */
export const LIVE_STYLE_TEXT = {
  strike: "Plain damage.",
  quick: "Weaker, but ready again sooner.",
  guard: "Blocks part of the next hit, for a few seconds.",
  power: "Makes your next three attacks stronger, or you faster, for a while.",
  heal: "Health back (twice a battle).",
  delay: "Slows the other creature and holds its moves back.",
  interrupt: "Cancels a move that is winding up, and stuns for a moment.",
  charge: "Huge damage after a wind-up. You can't move while it winds up, and an interrupt cancels it.",
  terrain: "Changes the ground under you or the other creature.",
};
// Seconds before a move can be used again, by style.
export const LIVE_COOLDOWN = { strike: 2.2, quick: 1.2, delay: 3.5, interrupt: 4, charge: 7, guard: 7, power: 10, heal: 9, terrain: 9 };
// Each form's numbers (no reach beyond 260 px, so attacks stay inside what the battle camera shows):
// `range` (how far it reaches), `speed` (px/s, things that fly or rush), `r` (radius
// of a shot or an area), `warn` (seconds a beam or area is shown before it lands), `width` (a beam's),
// `reach` (how far in front of the user a burst is centred), `turn` (how fast a homing shot turns,
// radians/s), `size` (a terrain move repaints the tiles up to this many tiles from its centre).
export const LIVE_FORM_STATS = {
  shot: { range: 220, speed: 300, r: 5 },
  homing: { range: 260, speed: 170, r: 5, turn: 2.4 },
  beam: { range: 260, width: 10, warn: 0.3 },
  burst: { range: 86, r: 56, reach: 24, warn: 0.2 }, // areas about 1.25 times wider than at first (the owner: wider, then "just a little smaller")
  drop: { range: 230, r: 36, warn: 0.55 },
  dash: { range: 100, speed: 500 }, // lunges: quick, so they are hard to dodge (the owner)
  self: { range: 0 },
  terrain: { range: 240, size: 1 },
  // The more kinds of attack ("move_variety"). `knock` (times the usual knock back) and `daze` (seconds stunned) for
  // a slam; `toss` (px) for a throw; `rise`/`fall` (s) for a sky dive; `hold` (s gathering) and `blast` (px) for an
  // orb; `half` (radians either side of the aim) for a cone.
  slam: { range: 120, speed: 540, knock: 2.4, daze: 0.35 },
  slash: { range: 150, speed: 650 },
  throw: { range: 110, speed: 520, toss: 90, daze: 0.4 },
  skydive: { range: 200, r: 34, rise: 0.4, fall: 0.45 },
  burrow: { range: 220, speed: 210, r: 30, daze: 0.25 },
  orb: { range: 230, speed: 175, r: 9, hold: 0.5, blast: 34 },
  cone: { range: 112, half: 0.55, warn: 0.3 },
  ring: { range: 0, r: 64, warn: 0.35 },
  // Attacks whose user travels a path of its own (prototype "battle_moves_new", pathmoves.js). `wide` (px a boomerang's
  // loop bulges to each side); `legs` and `lean` (radians off the straight line) for a zigzag; `ring` (px, the circle run
  // round the other creature); `back` (px) and `rise` (s) for a slingshot's hop back; `rise` (s out of sight), `behind`
  // (px past the other creature) and `strike` (px the cut back runs) for a blink; `hops`, and `rise`/`fall` (s) of each.
  boomerang: { range: 130, speed: 500, wide: 16 },
  zigzag: { range: 190, speed: 520, legs: 3, lean: 0.6, knock: 1.6, daze: 0.2 },
  orbit: { range: 150, speed: 560, ring: 44, knock: 2.2, daze: 0.3 },
  sling: { range: 210, speed: 720, back: 26, rise: 0.2 },
  blink: { range: 170, speed: 640, rise: 0.26, behind: 34, strike: 76 },
  hops: { range: 186, r: 24, rise: 0.12, fall: 0.14, hops: 3 },
};
// How fast a live battle runs next to the numbers above (the owner, 2026-11-28: creatures "move too fast in battles ...
// the speed should be a little slower"). Creatures walk (livebattle.js speedOf), shots fly and rushes run at this share
// of their speed, and warnings and dives last 1 / LIVE_PACE as long: the same distances and the same dodging, at a
// calmer pace (slowing only the walking made attacks easier to land and the last gym leaders much easier).
export const LIVE_PACE = 0.78;
// Moves that work differently from their aim's usual form, or with other numbers.
export const LIVE_TUNING = {
  pounce: { form: "dash", range: 110 },
  dawn_ray: { form: "beam" },
  charge: { form: "dash", range: 170, speed: 560 },
  thunderhead: { form: "beam", width: 20, range: 260 },
  meteor: { form: "drop", r: 56 },
  quick_jab: { range: 150, speed: 340 },
  bloom: { range: 0 },
  body_slam: { form: "slam", cooldown: 3 },
  slash_through: { form: "slash", cooldown: 2.6 },
  grapple_toss: { form: "throw", cooldown: 5 },
  sky_dive: { form: "skydive", cooldown: 5 },
  burrow: { form: "burrow", cooldown: 5 },
  energy_orb: { form: "orb", cooldown: 4 },
  cone_wave: { form: "cone", cooldown: 3 },
  shockwave: { form: "ring", cooldown: 4 },
  call_down: { form: "drop", r: 30, warn: 0.65, cooldown: 4 },
  focus_beam: { form: "beam", width: 14, cooldown: 4 },
  leap: { form: "skydive", range: 150 }, sky_orb: { form: "orb" }, // (without battle_moves_v2)
  blink_strike: { form: "blink", cooldown: 4 }, boomerang_dash: { form: "boomerang", cooldown: 4 }, zigzag_rush: { form: "zigzag", cooldown: 3 },
  ring_around: { form: "orbit", cooldown: 5 }, slingshot: { form: "sling", cooldown: 4 }, triple_hop: { form: "hops", cooldown: 5 }, // (prototype "battle_moves_new")
};
// With "move_variety" on, some older moves take the new shapes too (so every creature gets variety straight away).
export const LIVE_RESHAPE = {
  wildfire: { form: "cone" }, overgrowth: { form: "cone" },
  riptide: { form: "ring" }, resonance: { form: "ring", r: 70 },
  pounce: { form: "slash", range: 120 }, charge: { form: "slam", range: 170, speed: 560 },
};
// The live arena's ground (battlemap.js TERRAIN ids) that each terrain move lays.
export const LIVE_TERRAIN = { spring: "spring", coals: "coals", puddle: "mud" };
const LIVE_AIM_FORM = { line: "shot", column: "drop", burst: "burst", homing: "homing", self: "self" };
// ---------- the rebalanced moves (prototype "battle_moves_v2", livebattle.js `v2`) ----------
// The owner, 2026-11-30: "a lot of the battle moves are really imbalanced, and some don't really serve any real purpose.
// We need to rebalance them to be more fun, useful, and fair." Every attack keeps its own cooldown (no shared wait after a
// move), and every attack is tuned so the damage it can be expected to do a second, once its chance of landing is
// counted, is about the same: moves that reach far and are easy to land hit softer, moves that must be aimed well hit
// harder (tools/game_sim/move-audit.mjs measures it). Every attack has a heavy version too (VERSIONS; the owner, 2026-12-01:
// "hold to make it stronger"): hold its button and it hits about twice as hard, then waits about twice as long. Buying a
// move adds a way to fight, never strength.
export const V2_FORM_STATS = {
  ...LIVE_FORM_STATS,
  shot: { range: 220, speed: 330, r: 5 },            // a bolt: flies straight and fast, and has to land
  beam: { range: 260, width: 12, warn: 0.3, last: 0.45 }, // a full beam from the user, held for `last` s: leave the line first
  drop: { range: 230, r: 36, warn: 0.37 },            // 1.5 times quicker than before (the owner)
  cone: { range: 112, half: 0.55, warn: 0.3, knock: 3.2, daze: 0.15 }, // it pushes the other creature back (the owner)
  leap: { range: 150, r: 28, rise: 0.22, fall: 0.26 }, // jumps up (over shots and beams) and lands on the other creature
  skyorb: { range: 230, speed: 190, r: 9, blast: 30, rise: 0.28, fall: 0.32 }, // hops up, throws an orb from the top
  orb: { range: 230, speed: 200, r: 9, hold: 0.35, blast: 34 }, // gathers quicker
  ring: { range: 0, r: 80, warn: 0.35 },              // a little wider: it only hits up close
  skydive: { range: 200, r: 34, rise: 0.4, fall: 0.4 }, // aims at the other creature until the top of the dive (livebattle.js)
};
// Each attack's shape, power and cooldown (the normal version). Moves that aren't attacks work as before (LIVE_COOLDOWN).
export const LIVE_V2 = {
  // A bolt: long reach, has to land (about half do): it hits harder than the easy moves.
  tackle: { form: "shot", power: 39, cooldown: 2.4 },
  cinder: { form: "shot", power: 39, cooldown: 2.4 }, vine: { form: "shot", power: 39, cooldown: 2.4 },
  pebble: { form: "shot", power: 39, cooldown: 2.4 }, zap: { form: "shot", power: 39, cooldown: 2.4 },
  splash: { form: "shot", power: 39, cooldown: 2.4 }, shade: { form: "shot", power: 39, cooldown: 2.4 },
  quick_jab: { form: "shot", power: 25, cooldown: 1.4, range: 150, speed: 380 },
  trip: { form: "shot", power: 20, cooldown: 3.5 },
  // Easy to land from far away: soft.
  seeker: { form: "homing", power: 21, cooldown: 2.4 }, startle: { form: "homing", power: 16, cooldown: 4 },
  dawn_ray: { form: "beam", power: 30, cooldown: 2.6, width: 14 }, focus_beam: { form: "beam", power: 30, cooldown: 2.6, width: 14 },
  rockslide: { form: "drop", power: 25, cooldown: 2.6 }, thunderclap: { form: "drop", power: 25, cooldown: 2.6 },
  nightfall: { form: "drop", power: 25, cooldown: 2.6 }, night_strike: { form: "drop", power: 25, cooldown: 2.6 },
  call_down: { form: "drop", power: 25, cooldown: 2.6 },
  // Up close: the rushes land most of the time, the cone pushes back, the ring only hits what stands next to the user.
  wildfire: { form: "cone", power: 34, cooldown: 2.8 }, overgrowth: { form: "cone", power: 34, cooldown: 2.8 },
  cone_wave: { form: "cone", power: 34, cooldown: 2.8 },
  riptide: { form: "ring", power: 70, cooldown: 2.8 }, resonance: { form: "ring", power: 70, cooldown: 2.8 },
  shockwave: { form: "ring", power: 70, cooldown: 2.8 },
  body_slam: { form: "slam", power: 37, cooldown: 3 }, slash_through: { form: "slash", power: 32, cooldown: 2.6 },
  pounce: { form: "slash", power: 25, cooldown: 1.4, range: 120 }, grapple_toss: { form: "throw", power: 43, cooldown: 4 },
  // Jumps: up out of reach of shots and beams, then down where the other creature was at the top of the jump.
  leap: { form: "leap", power: 25, cooldown: 3 }, sky_dive: { form: "skydive", power: 44, cooldown: 4 },
  sky_orb: { form: "skyorb", power: 61, cooldown: 3.2 },
  // Hard to land: they hit hard.
  burrow: { form: "burrow", power: 68, cooldown: 4, speed: 260 }, energy_orb: { form: "orb", power: 77, cooldown: 3.4, speed: 230 },
  charge: { form: "slam", power: 95, cooldown: 5, range: 170, speed: 560, cast: 0.35 },
  thunderhead: { form: "beam", power: 89, cooldown: 5.5, width: 20, cast: 0.5 },
  meteor: { form: "drop", power: 84, cooldown: 6, r: 56, cast: 0.7 },
  // Attacks whose user travels a path of its own (prototype "battle_moves_new"). Tuned by simulation to sit inside the
  // moves above: none wins more than the best of them, none less than the ordinary ones (tools/game_sim/move-audit.mjs).
  blink_strike: { form: "blink", power: 31, cooldown: 3.4 }, boomerang_dash: { form: "boomerang", power: 21, cooldown: 3.2 },
  zigzag_rush: { form: "zigzag", power: 36, cooldown: 3 }, ring_around: { form: "orbit", power: 44, cooldown: 4 },
  slingshot: { form: "sling", power: 47, cooldown: 3.2 }, triple_hop: { form: "hops", power: 15, cooldown: 4.6 },
};
// The two versions of every attack (the owner asked for "a stronger version of each move with a much longer cooldown, and
// a weaker version with a shorter cooldown", then chose, 2026-12-01: "hold to make it stronger"). A tap is the normal
// version; holding the button (livebattle.js HOLD_S) the heavy one: about the same damage a second, in bigger, rarer hits.
// Up close (rings, cones, rushes: CLOSE) the chances to hit, not the cooldown, are what run out, so there the heavy
// version adds less power (simulated: a ring at double power won 9 fights in 10 against a weaker one).
export const VERSIONS = {
  normal: { name: "Normal", power: 1, cooldown: 1 },
  heavy: { name: "Heavy", power: 2, cooldown: 2.1 },
};
// The heavy version by shape (or by move), where twice the power and 2.1 times the wait isn't fair. Tuned by simulation
// (tools/game_sim/move-audit.mjs versions: a side that only taps against one that always holds wins about half, 45-55%):
// holding costs a moment, a big hit that misses wastes a long wait, and up close a hit lands less often once the other
// creature has seen the first one (there the heavy version adds less power and waits less).
export const HEAVY_TUNE = {
  shot: { power: 2, cooldown: 1.9 }, quick_jab: { power: 2, cooldown: 2.2 }, beam: { power: 2, cooldown: 1.8 },
  burrow: { power: 2, cooldown: 1.8 }, orb: { power: 2, cooldown: 1.7 },
  ring: { power: 1.7, cooldown: 1.9 }, cone: { power: 1.7, cooldown: 1.8 }, slam: { power: 1.7, cooldown: 1.6 },
  slash: { power: 1.7, cooldown: 1.5 }, throw: { power: 1.7, cooldown: 1.4 }, dash: { power: 1.7, cooldown: 1.6 },
  boomerang: { power: 1.7, cooldown: 1.8 }, zigzag: { power: 1.7, cooldown: 1.75 }, orbit: { power: 1.7, cooldown: 1.6 },
  sling: { power: 1.7, cooldown: 1.7 }, blink: { power: 1.7, cooldown: 1.5 }, hops: { power: 1.7, cooldown: 1.5 }, // (prototype "battle_moves_new")
};
/** Whether a move has a heavy version: attacks, but not the two there for what they do to the other creature (Trip slows
 * it, Startle cuts a wind-up short), nor the three that already wind up for a huge hit (Stampede, Thunderhead, Meteor:
 * simulated, holding them first only lost). */
export const hasHeavy = (m) => !!m && m.kind === "attack" && m.style !== "delay" && m.style !== "interrupt" && m.style !== "charge";
// Moves that aren't attacks, with the rebalanced moves (by style): heals give back a little less, and the ground and
// power-ups are ready again sooner (simulated: heals won the most, ground moves the least, in the one slot they share).
export const V2_SUPPORT = { heal: { power: 0.8 }, terrain: { cooldown: 6 }, power: { cooldown: 8 } };
// A creature brings at most three attacks and one move that isn't an attack (the owner's pick, 2026-12-01): with every
// attack on its own cooldown, more attacks meant more damage (simulated: four attacks won 63%, two attacks 36%).
export const V2_ATTACKS = 3;
/** (v2) The moves a creature brings: at most V2_ATTACKS attacks and one other move, in the order given (a fourth attack, or
 * a second other move, stays behind). battle.js loadout fills a set in this shape for the player. */
export function fitMoves(ids) {
  let attacks = 0, others = 0;
  return ids.filter((id) => {
    const m = MOVES.find((x) => x.id === id);
    if (!m) return false;
    const isAttack = m.kind === "attack";
    if (isAttack ? attacks >= V2_ATTACKS : others >= 1) return false;
    if (isAttack) attacks++; else others++;
    return true;
  });
}
const MIN_COOLDOWN = 0.7;
export const MAX_HIT_POWER = 130; // no one hit of any version stronger: about half a grown creature's health at most
/** The rebalanced live form of a move (prototype "battle_moves_v2"): as liveMove, plus `power` (this version's). */
function liveMoveV2(m, version) { // (worked out once for each; asked for several times a frame)
  const key = `${m.id}|${version}`; let q = formsV2.get(key); if (!q || q.m !== m) formsV2.set(key, q = { m, form: formV2(m, version) });
  return { ...q.form };
}
const formsV2 = new Map();
function formV2(m, version) {
  const t = LIVE_V2[m.id];
  if (!t || m.kind !== "attack") {
    const base = liveMove(m), k = V2_SUPPORT[m.style] || {};
    return { ...base, power: Math.round(m.power * (k.power || 1)), cooldown: k.cooldown || base.cooldown };
  }
  const form = t.form;
  const stats = { ...V2_FORM_STATS[form], ...t };
  if (stats.speed) stats.speed *= LIVE_PACE;
  for (const k of ["warn", "rise", "fall", "last"]) if (stats[k]) stats[k] /= LIVE_PACE;
  const heavy = version === "heavy" && hasHeavy(m);
  const v = heavy ? { ...VERSIONS.heavy, ...(HEAVY_TUNE[m.id] || HEAVY_TUNE[form] || {}) } : VERSIONS.normal;
  const k = v.power;
  const rush = form === "dash" || form === "slam";
  return {
    id: m.id, terrain: null, where: null, ...stats, form, version: heavy ? "heavy" : "normal",
    // (a version that would hit harder than MAX_HIT_POWER hits that hard, and is ready again that much sooner)
    power: Math.round(Math.min(MAX_HIT_POWER, t.power * k)),
    cooldown: Math.max(MIN_COOLDOWN, Math.round(t.cooldown * v.cooldown * Math.min(1, MAX_HIT_POWER / (t.power * k)) * 10) / 10),
    windup: m.style === "charge" ? (t.cast || m.cast || 1) * (rush ? 0.9 : 1.5) : stats.hold || 0,
  };
}

/** A move as it works in battles on this device now: the rebalanced move while prototype "battle_moves_v2" is on. */
export const liveNow = (m) => liveMove(m, { v2: feature("battle_moves_v2") });
/** An attack's power as battles use it now (the rebalanced moves' own numbers while that prototype is on). */
export const powerNow = (m) => (feature("battle_moves_v2") ? liveMove(m, { v2: true }).power : m.power);

/** How a move works in a live battle: {id, form, cooldown, windup (a charge's wind-up), range, ...form numbers, terrain}.
 * With `v2` (prototype "battle_moves_v2"), the rebalanced move, in `version` ("normal" or "heavy"), with its `power`. */
export function liveMove(m, { v2 = false, version = null } = {}) {
  if (v2) return liveMoveV2(m, version);
  const tuned = { ...(LIVE_TUNING[m.id] || {}), ...(LIVE_RESHAPE[m.id] && feature("move_variety") ? LIVE_RESHAPE[m.id] : {}) };
  const form = tuned.form || (m.kind === "terrain" ? "terrain" : m.kind === "attack" ? LIVE_AIM_FORM[m.aim] || "shot" : "self");
  const stats = { ...LIVE_FORM_STATS[form], ...tuned };
  if (stats.speed) stats.speed *= LIVE_PACE; // (the battle's pace)
  for (const k of ["warn", "rise", "fall"]) if (stats[k]) stats[k] /= LIVE_PACE;
  const rush = form === "dash" || form === "slam"; // (a lunge winds up quicker: harder to dodge)
  return {
    id: m.id, cooldown: LIVE_COOLDOWN[m.style] || 2,
    terrain: m.kind === "terrain" ? LIVE_TERRAIN[m.terrain] || m.terrain : null, where: m.where || null,
    ...stats, form,
    windup: m.style === "charge" ? (m.cast || 1) * (rush ? 0.9 : 1.5) : stats.hold || 0, // (an orb gathers for `hold`)
  };
}

// A different rule each week keeps any one team from being "the answer".
export const WEEKLY_RULES = [
  { id: "open", name: "Open week", text: "Any creatures, any moves." },
  { id: "basic", name: "Basic moves only", text: "Moves bought in the shop sit this week out.", icon: "starters" },
  { id: "no_heal", name: "No healing", text: "Healing moves are not allowed." },
  { id: "warm", name: "Ember, Spark and Stone", text: "Only Ember, Spark and Stone creatures.", types: ["ember", "spark", "stone"] },
  { id: "cool", name: "Tide, Grove and Dusk", text: "Only Tide, Grove and Dusk creatures.", types: ["tide", "grove", "dusk"] },
  { id: "solo", name: "One on one", text: "Teams of one." , team: 1 },
];
export const BATTLE_UNLOCK_WORDS = 20; // saved vocab words needed before battles open (the owner: "Unlock battling at 20 words")

// ---------- the garden ----------
// Buildings that make glow (rules in idle.js). `rate` is glow an hour at tier 1, `cost` the glow to
// build it; `trait` is the study habit it does best for; `need` is what must be done before it
// can be built. Art: structure/<id>_<tier 1-3>.png, and structure/plot.png for an empty plot.
export const STRUCTURES = [
  { id: "word_sprout", name: "Word Sprout", rate: 12, cost: 40, trait: "curious", text: "A plant that grows glowing letters. Does best for the curious: looking words up." },
  { id: "echo_shell", name: "Echo Shell", rate: 20, cost: 150, trait: "listener", text: "A shell that hums with what it has heard. Does best for listeners.",
    need: { stat: "goals", n: 2, text: "Reach your daily goal twice", one: { text: "Finish your flashcards on 2 days" } } },
  { id: "page_lantern", name: "Page Lantern", rate: 20, cost: 150, trait: "reader", text: "A lantern folded from pages. Does best for readers.",
    need: { stat: "lookups", n: 30, text: "Look up 30 words" } },
  { id: "ink_well", name: "Ink Well", rate: 34, cost: 500, trait: "collector", text: "A small well of ink. Does best for collectors of words.",
    need: { stat: "words", n: 50, text: "Save 50 words" } },
  { id: "memory_stone", name: "Owl Roost", rate: 55, cost: 1600, trait: "collector", text: "A perch for wise owls who never forget. Does best for collectors.",
    need: { mature: 5, text: "Know 5 words well (through battles)" } },
  { id: "star_loom", name: "Star Loom", rate: 90, cost: 5000, trait: null, text: "A loom that weaves starlight. Steady for everyone.",
    need: { stardust: 1, text: "Release a grown creature once" } },
];
export const TIER_RATE = [0, 1, 2.5, 6];   // how much more a building makes at each tier
export const TIER_COST = [0, 1, 5, 22];    // how much more each tier costs (tier 1 is building it)
// Six plots across the habitat. `x` is where each stands in the scene; `need` opens it (or a key does).
export const PLOTS = [
  { x: 28, need: { hatched: true, text: "Hatch your first creature" } },
  { x: 292, need: { stat: "goals", n: 3, text: "Reach your daily goal 3 times", one: { text: "Finish your flashcards on 3 days" } } },
  { x: 80, need: { stat: "words", n: 30, text: "Save 30 words" } },
  { x: 240, need: { streak: 5, text: "Keep a 5-day streak" } },
  { x: 132, need: { mature: 10, text: "Know 10 words well (through battles)" } },
  { x: 188, need: { stardust: 1, text: "Release a grown creature once" } },
];
// Food is bought with glow and raises a creature's hearts; each element has a favourite.
export const FOODS = [
  { id: "food_berry", name: "Berry", glow: 30, loves: "ember" }, { id: "food_fish", name: "Fish", glow: 30, loves: "tide" },
  { id: "food_leaf", name: "Leaf", glow: 30, loves: "grove" }, { id: "food_spark", name: "Spark candy", glow: 30, loves: "spark" },
  { id: "food_crystal", name: "Rock sugar", glow: 30, loves: "stone" }, { id: "food_cake", name: "Moon cake", glow: 30, loves: "dusk" },
];
// Supplies are bought with glow or with gems (gems come only from things done: badges, raids, league rises, full
// bloom, and now and then a rare roll in the flashcards, loot.js).
export const SUPPLIES = [
  { id: "potion", name: "Potion", glow: 150, text: "In a wild battle, restores half of a creature's health once." },
  { id: "xp_boost", name: "XP boost", gems: 2, text: "Doubles XP from looking up, saving and reviewing words for 20 minutes." },
  { id: "incubator", name: "Incubator", gems: 4, text: "Warms an egg so it grows alongside the creature in your habitat." },
  { id: "key", name: "Plot key", gems: 5, text: "Opens the next building plot without waiting for its milestone." },
  { id: "egg", name: "Mystery egg", gems: 6, icon: "egg_mystery", text: "A new egg for your roster. Its element leans toward how you study." },
];

// Weekly raid bosses: the things that get in a learner's way. A guild wears one down together.
export const BOSSES = [
  { id: "mumbler", name: "The Mumbler", text: "A fog of garbled speech." },
  { id: "blank_page", name: "The Blank Page", text: "It stares back at you." },
  { id: "static", name: "Static", text: "Noise where the words should be." },
  { id: "forgetting", name: "The Forgetting", text: "It fades whatever you don't revisit." },
];
export const RAID_HP_PER_MEMBER = 150; // right answers needed per guild member in a week
export const LEAGUES = ["Bronze", "Silver", "Gold", "Diamond"];

// Badges are permanent and completable: a record of what you have done, never taken away.
export const BADGES = [
  { id: "first_word", name: "First word", text: "Look up a word" },
  { id: "first_hatch", name: "First hatch", text: "Hatch an egg" },
  { id: "goal_10", name: "Ten goals", text: "Reach your daily goal 10 times", one: { name: "Ten full days", text: "Finish your flashcards on 10 days" } },
  { id: "streak_7", name: "One week", text: "A 7-day streak" },
  { id: "streak_30", name: "One month", text: "A 30-day streak" },
  { id: "streak_100", name: "Hundred days", text: "A 100-day streak" },
  { id: "words_100", name: "100 words", text: "Save 100 words" },
  { id: "words_1000", name: "1000 words", text: "Save 1000 words" },
  { id: "listener", name: "Listener", text: "Fill the listening habit" },
  { id: "reader", name: "Reader", text: "Fill the reading habit" },
  { id: "collector", name: "Collector", text: "Fill the collecting habit" },
  { id: "grown", name: "Fully grown", text: "Raise a creature until it is fully grown", art: "adult_sage" },
  { id: "friend_battle", name: "Friendly rival", text: "Finish a battle with a friend" },
  { id: "raid_win", name: "Raid", text: "Help defeat a weekly boss" },
  // (`proto`: shown and earned only where that prototype is on, until it is released: prototype.js)
  { id: "legend_feast", name: "Legendary feast", text: "Feed your creature a fish of Legendary rarity or better", proto: "legend_feast" },
  { id: "five_star", name: "Perfect talent", text: "Hatch a creature born with top talents in everything", proto: "talents" },
];

// ---------- habitat ----------
export const HABITAT = { size: [320, 144], ground: 124, themes: ["meadow", "oasis", "forest", "shore"], layers: ["sky", "far", "mid", "ground"] };
// What each habitat is called where the owner picks one.
export const SCENES = { meadow: "City park", oasis: "Oasis", forest: "Night woods", shore: "Shore" };
// The little speech bubbles a creature shows above its head (fx/emote_<id>.png, 12x12).
export const EMOTES = ["love", "hungry", "sleepy", "music", "question", "exclaim", "sweat", "idea"];

// ---------- art files ----------
/** The menus' small pictures that are 16 px: all the others in icon/ are PixelLab's, 32 px, shown at the same sizes (2026-12-30). */
const SMALL_ICONS = new Set(["coin", "gem", "streak", "edit", "move_attack", "check", "arrow", "close", "fish_shadow", "freeze_badge"].map((id) => `icon/${id}.png`));
const iconSize = (file, size) => (file.startsWith("icon/") && !file.startsWith("icon/move/") && !SMALL_ICONS.has(file) ? [32, 32] : size);
const SHEET = (frames, w, h) => ({ w: w * frames, h, frames });

/** Every art file the game loads: {file, w, h, kind, frames?, hint?}. `kind` and `hint` are only
 * for the placeholder generator. */
export function artFiles() {
  const out = [];
  const add = (file, size, kind, hint = {}) => { const [w, h] = iconSize(file, size); out.push({ file, w, h, kind, ...hint }); };
  // The creatures: each one's animation strips, made from its drawing by tools/game_art/beasts.py and anim.py
  // ("beast" art is hand-made only, so the placeholder generator leaves it alone).
  for (const b of BEASTS) {
    for (const [name, size] of beastLayers(b)) add(`creature/beast/${b.id}/${name}.png`, size, "beast", { id: b.id });
    if (b.young) for (const [name, size] of beastLayers(b.young)) add(`creature/beast/${b.id}/hatchling/${name}.png`, size, "beast", { id: b.id });
  }
  // their new looks, beside the old (creatureart.js)
  for (const [id, b] of Object.entries(NEW_LOOKS)) {
    for (const [name, size] of beastLayers(b)) add(`${newDir(id)}${name}.png`, size, "beast", { id });
    if (b.young) for (const [name, size] of beastLayers(b.young)) add(`${newDir(id)}hatchling/${name}.png`, size, "beast", { id });
    if (b.egg) add(`${newDir(id)}egg.png`, [32, 32], "beast", { id });
  }
  for (const t of TYPE_IDS) {
    add(`egg/${t}.png`, [32, 32], "egg", { type: t });
    add(`icon/type_${t}.png`, [16, 16], "icon", { type: t });
  }
  for (const n of [1, 2, 3]) add(`egg/crack_${n}.png`, [32, 32], "crack", { n });
  for (const theme of HABITAT.themes) {
    for (const layer of HABITAT.layers) add(`habitat/${theme}/${layer}.png`, HABITAT.size, "layer", { theme, layer });
  }
  // Lantern bay's backdrop (fishdata.js LANTERN_BAY: the pond only, not a habitat to live in; drawn by hand)
  for (const layer of HABITAT.layers) add(`habitat/harbour/${layer}.png`, HABITAT.size, "layer", { theme: "harbour", layer });
  add("habitat/sun.png", [24, 24], "sun");
  add("habitat/moon.png", [24, 24], "moon");
  add("habitat/cloud_1.png", [48, 16], "cloud");
  add("habitat/cloud_2.png", [32, 12], "cloud");
  for (const id of ["star", "plus", "gem", "heart", "zzz", "note"]) add(`fx/${id}.png`, [8, 8], "particle", { id });
  for (const [id, frames, s] of [["sparkle", 4, 16], ["dust", 4, 16], ["burst_lucky", 6, 48], ["burst_jackpot", 8, 64], ["hatch", 8, 64], ["levelup", 8, 64]]) {
    const sheet = SHEET(frames, s, s);
    add(`fx/${id}.png`, [sheet.w, sheet.h], "sheet", { id, frames });
  }
  for (const id of ["xp", "coin", "streak", "freeze", "hint", "goal"]) add(`icon/${id}.png`, [16, 16], "icon", { id });
  for (const it of ITEMS) add(`item/${it.id}.png`, SLOTS[it.slot].size, "item", { id: it.id, slot: it.slot });
  // Hatchlings wear smaller versions of everything but shirts (tools/game_art/small_items.py; same canvas and socket).
  for (const it of ITEMS) if (it.slot !== "shirt") add(`item/small/${it.id}.png`, SLOTS[it.slot].size, "extra");
  for (const it of DECOR) add(`${it.id}.png`, [it.size, it.size], "decor", { id: it.id });
  for (const t of TYPE_IDS) {
    add(`battle/hit_${t}.png`, [160, 32], "sheet", { id: "hit", frames: 5 });
    add(`battle/shot_${t}.png`, [48, 16], "sheet", { id: "shot", frames: 3 });
  }
  for (const id of ["shield", "heal", "boost"]) add(`battle/${id}.png`, [288, 48], "sheet", { id, frames: 6 });
  add("battle/pad_player.png", [64, 16], "pad");
  add("battle/pad_rival.png", [64, 16], "pad");
  for (const id of ["move_attack", "move_guard", "move_boost", "move_heal", "stat_hp", "stat_atk", "stat_def", "stat_spd"]) add(`icon/${id}.png`, [16, 16], "icon", { id });
  for (const b of BADGES) add(`badge/${b.art || b.id}.png`, [24, 24], "badge", { id: b.id });
  for (const b of BOSSES) {
    add(`boss/${b.id}_idle.png`, [192, 96], "boss");
    add(`boss/${b.id}_hurt.png`, [96, 96], "boss");
    add(`boss/${b.id}_down.png`, [96, 96], "boss");
  }
  for (const l of LEAGUES) add(`icon/league_${l.toLowerCase()}.png`, [24, 24], "icon", { id: "league" });
  // Art added after the first brief (game/ASSET_LIST.md section 7). Its `kind` is "extra": real art only,
  // the placeholder generator leaves it alone.
  const extra = (file, size) => add(file, size, "extra");
  for (const m of MOVES) if (!m.icon) extra(`icon/move/${m.id}.png`, [16, 16]);
  for (const id of ["night_owl", "early_bird", "streak_7", "flawless", "comeback"]) extra(`icon/tag_${id}.png`, [16, 16]);
  for (const id of Object.keys(VARIANTS)) if (!VARIANTS[id].collector || VARIANTS[id].drawn) extra(`icon/form_${id}.png`, [16, 16]);
  for (const id of TRAITS) extra(`icon/trait_${id}.png`, [16, 16]);
  for (const r of WEEKLY_RULES) extra(`icon/rule_${r.icon || r.id}.png`, [16, 16]);
  for (const id of ["shop", "wardrobe", "roster", "badges", "habitat"]) extra(`icon/nav_${id}.png`, [16, 16]);
  for (const id of ["close", "star", "badge", "trophy", "battle", "edit", "evolve", "combo", "surge", "rating", "egg",
    "glow", "release", "trade", "rival", "defence", "raid", "clock"]) extra(`icon/${id}.png`, [16, 16]);
  extra("ui/pip_on.png", [8, 8]);
  extra("ui/pip_off.png", [8, 8]);
  extra("ui/slot_empty.png", [24, 24]);
  extra("structure/plot.png", [32, 32]);
  for (const s of STRUCTURES) for (const tier of [1, 2, 3]) extra(`structure/${s.id}_${tier}.png`, tier === 3 ? [48, 48] : [32, 32]);
  for (const f of FOODS) extra(`icon/${f.id}.png`, [16, 16]);
  for (const id of ["potion", "key", "incubator", "xp_boost", "gem", "stardust", "heart_full", "heart_empty"]) extra(`icon/${id}.png`, [16, 16]);
  extra("icon/streak_shield.png", [16, 16]); // found in the flashcards' rolls (loot.js): it saves a run of right answers from one miss
  for (const [id, s] of [["evolve", 64], ["ready", 32]]) extra(`fx/${id}.png`, [s * FX_FRAMES[id], s]);
  for (const id of ["faint", "glance"]) extra(`battle/${id}.png`, [32 * BATTLE_FRAMES[id], 32]);
  for (const [id, n, s] of [["surge", 6, 48], ["combo_fire", 4, 16]]) extra(`fx/${id}.png`, [s * n, s]);
  extra("fx/question.png", [8, 8]);
  extra("fx/spark.png", [8, 8]);
  for (const size of Object.keys(SHADOW)) extra(`fx/shadow_${size}.png`, SHADOW[size]);
  extra("habitat/rain.png", [32, 32]);
  // The Wellspring Trail and its cave (prototype "glyph_cave", glyphcave-ui.js; hand-drawn: game/art-src/cave/)
  for (const [id, size] of [["cave_wall", [176, 16]], ["wellspring", [288, 64]], ["waystone", [32, 32]], ["pillar", [20, 52]],
    ["cave_mouth", [64, 56]], ["hill_rocks", [32, 24]], ["pool", [96, 24]], ["mini_glyph", [28, 20]], ["waterfall", [384, 48]], ["stream", [352, 96]]]) extra(`cave/${id}.png`, size); // (waterfall, stream: prototype "trail_waterfall")
  // Lantern Cove (prototype "lantern_cove", glyphcove-ui.js; hand-drawn: game/art-src/cove/): the houses with windows in
  // two frames (by day; lit from inside), the lighthouse dark and lit (glyphcove.js COVE_PIECES, LIGHTHOUSE)
  for (const [id, size] of [["tall_house", [96, 61]], ["laundry", [138, 26]], ["fish_stall", [80, 34]], ["lantern_string", [216, 15]], ["cottage", [112, 44]], ["long_house", [156, 56]],
    ["hill_house", [50, 44]], ["fish_rack", [40, 30]], ["boathouse", [88, 56]], ["tiny_hut", [60, 36]], ["round_house", [88, 46]],
    ["balcony_house", [104, 70]], ["boat", [40, 18]], ["stilt_house", [92, 62]], ["lighthouse", [144, 120]]]) extra(`cove/${id}.png`, size);
  extra("cove/waterwheel.png", [108, 27]); // (the long house's wheel, 4 frames: glyphcove-ui.js WHEEL; prototype "cove_life" turns it)
  extra("cove/hen.png", [40, 10]); extra("cove/cat.png", [56, 9]); // (prototype "cove_life": glyphcove-ui.js HENS, CAT)
  extra("cove/bell_post.png", [54, 28]); // (prototype "cove_life": glyphcove-ui.js BELL)
  extra("cove/gull.png", [48, 8]); // (prototype "cove_life": the bay's gulls, 4 frames: glyphcove-ui.js GULLS)
  extra("glyph/fog_wisps.png", [144, 48]); // (prototype "fog_wisps", glyphfog-ui.js: the Forgetting's last wisps, 3 shapes x 3 frames)
  // The seasonal festival (prototype "seasons_festival", festival-ui.js; hand-drawn: game/art-src/festival/)
  for (const s of ["spring", "summer", "autumn", "winter"]) { extra(`festival/bunting_${s}.png`, [48, 12]); extra(`festival/${s}_table.png`, [36, 26]); }
  extra("festival/lantern.png", [10, 16]);
  for (const id of EMOTES) extra(`fx/emote_${id}.png`, [12, 12]);
  for (const id of ["gift", "check", "lock", "egg_mystery", "arrow"]) extra(`icon/${id}.png`, [16, 16]);
  for (const id of ["panel", "panel_dark", "bubble", "button", "button_pressed", "button_disabled", "rarity_common", "rarity_lucky", "rarity_jackpot"]) extra(`ui/${id}.png`, [24, 24]);
  extra("ui/bar_frame.png", [48, 8]);
  extra("ui/bar_fill.png", [4, 4]);
  extra("ui/digits.png", [160, 10]);
  // Live battles: the moves' effects (battle/fx/README.md: strips of square frames, [frames, size]).
  for (const t of TYPE_IDS) {
    for (const [kind, n, s] of [["projectile", 4, 16], ["impact", 6, 32], ["burst", 8, 64], ["beam", 4, 16], ["trail", 4, 8]]) extra(`battle/fx/${t}_${kind}.png`, [n * s, s]);
  }
  for (const [kind, n, s] of [["guard", 6, 48], ["heal", 6, 48], ["power", 6, 48], ["charge", 4, 48], ["delay", 4, 32], ["interrupt", 4, 32],
    ["terrain", 6, 32], ["faint", 6, 48], ["dust", 4, 16], ["miss", 4, 32]]) extra(`battle/fx/${kind}.png`, [n * s, s]);
  for (const id of ["burn", "wet", "spark", "leaf", "rock", "dark"]) extra(`battle/fx/status_${id}.png`, [32, 8]);
  // ...and the arenas' ground and props (battle/terrain/README.md; the list is battlemap.js's): an edge sheet and
  // four middle tiles per ground, the moving ones also once per frame, and each prop at its own size.
  for (const g of Object.values(ARENA_GROUND)) {
    extra(g.art.edges, [64, 64]);
    extra(g.art.fill, [64, 16]);
    if (g.anim) { extra(g.art.edges.replace(".png", "_anim.png"), [256, 64]); extra(g.art.fill.replace(".png", "_anim.png"), [64, 64]); }
  }
  for (const pr of Object.values(ARENA_PROPS)) extra(pr.art, pr.size);
  // Fishing (fishdata.js): each fish, the pond's pieces, the habitat's aquarium, and the icons of its screens.
  for (const f of FISH) extra(`fish/${f.id}.png`, FISH_ART);
  for (const id of REMADE_FISH) extra(`fish/remade/${id}.png`, FISH_ART); // (the fish redrawn by hand, prototype "aquarium_art")
  extra("fish/dock.png", [78, 52]);
  // (the fishing spots' new hand-made pieces, prototype "pond_rework": pondscenes.js)
  for (const [id, size] of [["shroom_bluecap", [16, 26]], ["shroom_amber", [20, 18]], ["shroom_parasol", [22, 22]], ["shroom_bells", [20, 24]], ["shroom_puff", [20, 14]],
    ["shroom_shelf", [22, 22]], ["shroom_toadstool", [34, 40]], ["basalt", [30, 34]], ["vent", [20, 14]], ["lava_cracks", [72, 14]], ["watchtower", [48, 80]],
    ["lily_pads", [48, 12]], ["reeds", [18, 28]], ["mooring_post", [12, 22]], ["lobster_pot", [20, 15]], ["crystal_spire", [34, 50]], ["crystal_spire_pink", [28, 38]],
    ["geode", [34, 24]], ["stalactites", [96, 26]], ["crag", [160, 56]], ["stone_landing", [64, 20]]]) extra(`fish/pond/${id}.png`, size);
  for (const [id, size] of [["aq_floor", [64, 12]], ["aq_kelp", [216, 34]], ["aq_grass", [216, 15]], ["aq_rocks", [30, 16]]]) extra(`fish/${id}.png`, size); // (the aquarium's pieces, prototype "aquarium_art")
  extra("fish/bobber.png", [8, 8]);
  extra("fish/tank.png", [32, 24]);
  for (const id of ["fishing", "fish_shadow", "luck", "pearl", "basket", "fishdex", "aquarium", ...RODS.map((r) => `rod_${r.id}`)]) extra(`icon/${id}.png`, [16, 16]);
  // ...and anything else the arenas draw (the decals on the ground...), as battlemap.js lists it
  const listed = new Set(out.map((f) => f.file));
  for (const file of arenaArtFiles()) if (!listed.has(file)) { listed.add(file); extra(file, [16, 16]); }
  return out;
}

// Frames in each effect strip. FX_FRAMES are the files in fx/ that the habitat plays; BATTLE_FRAMES are in battle/.
export const FX_FRAMES = { sparkle: 4, dust: 4, burst_lucky: 6, burst_jackpot: 8, hatch: 8, levelup: 8, evolve: 8, ready: 4 };
export const BATTLE_FRAMES = { hit: 5, shot: 3, shield: 6, heal: 6, boost: 6, faint: 5, glance: 4 };
// The shadow under a creature, by body size: fx/shadow_<size>.png.
export const SHADOW = { s: [16, 4], m: [24, 5] };
