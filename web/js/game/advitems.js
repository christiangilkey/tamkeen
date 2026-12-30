// Adventure mode's items (prototype "adventure"; game/ADVENTURE-PLAN.md section 5, game/WORLD-BIBLE.md section 5). No
// screen code: the items, their tiers and how copies stack, the chests' odds, the relics, and the "hooks" the area
// (advbattle.js) asks at each moment of play: a hit landed, a hit taken, a fight won, a creature swapped in...
//
// The reward rules hold here (the owner's, and the plan's section 13): an item's power exists only inside a run,
// against the game's own foes, and is gone when the run ends (only the Item book, advbook.js, remembers what was
// found). Nothing here gives coins, is bought with money, pays for tapping, answers or skips a real flashcard, or marks
// a creature as better or worse. Hint cards only ever help the game's own battle questions, never real cards.
//
// How the hooks work, in plain words: each one is handed the run's items ({id: copies}), a little state for the area
// (`st`, from newItemState) and what just happened, and gives back numbers and a short list of "fx" for advbattle.js
// to carry out. The fx verbs (each a plain object with `do`):
//   burn {s, dps}         the foe burns for s seconds, dps a second
//   ring {after, dmg}     the same foe is hit again `after` seconds later (Echo bell)
//   bolt {dmg}            lightning strikes the foe (Storm crown, Watch... the relic Storm bottle: the nearest foe)
//   copy {after, dmg}     a shadow copy of the move hits the foe (Twin shadow)
//   arc {dmg, r}          the hit jumps to one other foe within r px (Static coil)
//   root {s} / stun {s}   the foe can't move / can't act for s seconds (Full stop's stun too: the gold stars)
//   confuse {s}           the foe is muddled for s seconds: it wanders, or attacks the nearest other foe (Jumbled
//                         letters; advstatus.js; a guardian 1 s at most)
//   patch {s, r, dps}     a patch of fire on the ground where the foe stands (Ifrit cinder); it hurts foes only
//   reflect {dmg}         the foe that hit is hurt back (Thorn vest, Geode core, Echo of the feather)
//   revive {hp}           the creature that would have fainted stays up at hp × its health (Phoenix plume)
//   slow_time {s}         foes act at half speed for s seconds (Moon halo)
//   unseen {s}            foes lose sight of the creature for s seconds (Half shadow, the relic Rope)
//   shield {hp, s}        a shield of hp health for s seconds (Tide shell, Second wind)
//   wave {r, push, slow}  a wave round the creature pushes foes away and slows them (Leviathan wake)
//   heal {frac}           heal frac of the creature's health
//   buff {atk, spd, s}    + atk and spd (shares) for s seconds (Herald's horn)
//   hint {}               a hint card turns up by the creature (Wanderer's lantern, the relic Muffle whistle)
//   heavy {}              the next move goes off as its held (heavy) version, free (Glyph chalk)
//   reveal {s}            the whole map shows for s seconds (the relic Fog bell)
//   clock {mult, s}       the fog clock runs at mult for s seconds (the relic Hourglass)
//   flee {}               the creature walks out of the fight: the foes near lose interest (the relic Rope)
// An item with `proto` (a prototype's id) is in the pools and the Item book only while that prototype is on (inPlay);
// a save keeps it either way, so turning prototype mode off and on loses nothing.
// Every number is a starting point, tuned by simulation (tools/game_sim/adventure-sim.mjs --run).

import { lamp } from "./lampwords.js";
import { said } from "./waywords.js";
import { feature } from "../prototype.js"; // (items behind a prototype: inPlay)

// ---------- tiers ----------
// The plan's six (RoR2's white / green / red / yellow / lunar / void), in Resurrect 64 colours (ART-STYLE.md): the
// Fog-touched violet is the palette's (905ea9, a884f3), never the app's plum, which is kept for new words (DESIGN.md).
export const TIERS = {
  common: { name: "Common", colour: "#c7dcd0", dark: "#625565" },
  uncommon: { name: "Uncommon", colour: "#1ebc73", dark: "#165a4c" },
  legendary: { name: "Legendary", colour: "#f9c22b", dark: "#9e4539" },
  guardian: { name: "Guardian", colour: "#d5e04b", dark: "#676633" },
  fog: { name: "Fog-touched", colour: "#a884f3", dark: "#905ea9" },
  echo: { name: "Echo", colour: "#c32454", dark: "#831c5d" },
};
export const TIER_IDS = Object.keys(TIERS);

// ---------- the items ----------
// stack: "add" (each copy adds the same), "less" (each copy adds less and never reaches 100%: 1 − 1 / (1 + n × copies)),
// "mult" (each copy multiplies by n), "fewer" (Glyph chalk: fewer needed each copy), "uses" (one more use a copy),
// "longer" (lasts longer each copy). `n` is the number a copy (or k). `text` is the effect in plain words and `per` how
// copies stack; `price` a Fog-touched item's drawback; `partner` the item an Echo replaces; `guardian` the guardian
// (boss id) that drops it; `lore` its one line for the Item book (WORLD-BIBLE.md section 5).
const it = (id, tier, name, stack, n, text, per, lore, extra = {}) => ({ id, tier, name, stack, n, text, per, lore, ...extra });
// How copies of a "less" item add up, with its own numbers filled in (cardOf perArgs): each copy adds a little less.
const LESS = "{0}% with 1 copy, {1}% with 2, {2}% with 3";

export const ITEMS = [
  // Common (13: the Capsule pouch, the Muffle scarf and the Bright button went, the owner 2026-12-13)
  it("pebble_charm", "common", "Pebble charm", "add", 0.06, "+6% attack", "+6% attack a copy",
    "A river pebble on a cord, smooth from a hundred years of thumbs."),
  it("thick_hide", "common", "Thick hide", "add", 0.08, "+8% health", "+8% health a copy",
    "Tanned by Suri's mother. \"Thick hide, warm heart.\""),
  it("quick_sandals", "common", "Quick sandals", "add", 0.07, "+7% walking speed", "+7% a copy",
    "Woven of willow grass. They remember every road they walked."),
  it("lucky_feather", "common", "Lucky feather", "less", 0.11, "A chance to dodge a foe's attack", LESS,
    "A fog gull's feather, from before it forgot its call."),
  it("whetstone", "common", "Whetstone", "less", 0.11, "Held (heavy) moves fill faster", LESS,
    "From the Ember springs kilns. It sharpens a move the way you sharpen a word: by use."),
  it("cooling_leaf", "common", "Cooling leaf", "mult", 0.94, "Moves are ready again sooner", "cooldowns × 0.94 a copy",
    "A willow leaf that is always wet with spray."),
  it("tinder_pouch", "common", "Tinder pouch", "add", 0.08, "8% chance a hit sets the foe burning", "+8% a copy",
    "Ebb keeps one for the lamp. This is her spare."),
  it("tide_shell", "common", "Tide shell", "add", 0.1, "A creature stepping in gets a shield", "+10% of its health a copy",
    "Hold it to your ear: the sea says your name."),
  it("moth_jar", "common", "Moth jar", "add", 0.01, "Picking up letters heals 1%", "+1% a copy",
    "The moths in it eat dust, not words. Clem says they're friends."),
  // (muffle_scarf, the Muffle scarf, removed with its Echo: the owner, 2026-12-13; old saves drop them, cleanRun)
  it("root_boots", "common", "Root boots", "add", 0.1, "Standing still for 1 s: +10% defence", "+10% a copy",
    "Clem's garden boots. Stand still long enough and they sprout."),
  // (hint_pouch, the Hint pouch and then the Capsule pouch, removed: the owner, 2026-12-13; old saves drop it, cleanRun)
  it("ink_drop", "common", "Ink drop", "add", 0.05, "Foes you hit take +5% from you", "+5% a copy",
    "The Collector's own ink. It marks whatever it touches as owned."),
  it("trail_map", "common", "Trail map", "add", 1, "The map shows satchels and the Waystone", "and the foes, from 2 copies",
    "Drawn by Lou, long ago, before he stopped walking."),
  it("lead_sinker", "common", "Lead sinker", "add", 0.25, "One attack hits 25% harder", "+25% a copy",
    "Off a net at the pier. Whatever it's tied to, lands.", { proto: "adv_move_ups", up: { dmg: true }, icon: "pebble_charm" }),
  it("coiled_spring", "common", "Coiled spring", "mult", 0.75, "One attack is ready again 25% sooner", "its wait × 0.75 a copy",
    "Out of the fort's old clock. It can't wait either.", { proto: "adv_move_ups", up: { cd: true }, icon: "cooling_leaf" }),
  it("kettle", "common", "Kettle", "add", 0.08, "Heal 8% after each foe you beat", "+8% a copy",
    "Tuck's old travel kettle. It still whistles the first notes of a song."),

  // (prototype adv_jump, the jump set; see the Skipping stone below)
  it("springy_moss", "common", "Springy moss", "add", 0.15, "Jumps carry 15% farther", "+15% a copy (45% at most)",
    "It grew on the old bridge's stones. The bridge is gone; the bounce stayed.", { proto: "adv_jump", side: true, icon: "cooling_leaf" }),
  it("landing_bell", "common", "Landing bell", "add", 2, "For 2 s after landing from a jump, walk 20% faster", "+1 s a copy",
    "A Muffle sewed it to her heel so the others could hear her come home.", { proto: "adv_jump", side: true, more: 1, icon: "echo_bell" }),
  it("tailwind_ribbon", "common", "Tailwind ribbon", "add", 0.1, "Walk 10% faster while no foe is after you", "+10% a copy (30% at most)",
    "Tie it to anything, and the wind remembers which way you were going.", { proto: "adv_jump", side: true, icon: "bargain_ribbon" }),

  // Uncommon (12, the Bright button among them at half weight)
  it("echo_bell", "uncommon", "Echo bell", "add", 0.2, "Held moves ring again 0.5 s later for 20%", "+20% a copy",
    "The Echo mines' bell. It answers a moment late."),
  it("thorn_vest", "uncommon", "Thorn vest", "add", 0.15, "15% of the damage you take goes back to the foe", "+15% a copy",
    "Grown, not sewn. Suri won't touch it."),
  it("second_wind", "uncommon", "Second wind", "add", 0.2, "When a creature faints, the next comes in with a shield", "+20% of its health a copy",
    "A Wayfarer's whistle: one blow and someone comes running."),
  it("glyph_chalk", "uncommon", "Glyph chalk", "fewer", 5, "Right battle answers draw glyphs; 5 make your next move a free held one", "one glyph fewer a copy (5, 4, 3...)",
    "Muffle letters drawn on a paw. They light when you're right."),
  it("wanderers_lantern", "uncommon", "Wanderer's lantern", "add", 0.05, "A letter capsule at the start of each fight; opening one heals 5%", "+5% healing a copy",
    "Every Wayfarer carries one. The light is for the next traveller."),
  it("fog_lantern", "uncommon", "Fog lantern", "add", 1, "Satchels show the item inside before you open them", "and the map shows them, from 2 copies",
    "Its glass was ground at the Crystal grotto. Fog doesn't like crystal."),
  it("heralds_horn", "uncommon", "Herald's horn", "longer", 6, "After each foe you beat: +25% speed and attack for 6 s", "3 s longer a copy",
    "Bo's second-best horn. \"Listen! Listen!\""),
  it("spring_water", "uncommon", "Spring water", "mult", 2, "Healing ground heals double; burning ground hurts half", "× 2 again a copy",
    "Wellspring water, carried in a gourd."),
  it("wayfarers_pack", "uncommon", "Wayfarer's pack", "less", 0.11, "A satchel sometimes holds two items", LESS,
    "Wick's old pack, patched many times. There is always room."),
  it("bargain_ribbon", "uncommon", "Bargain ribbon", "less", 0.18, "Everything costs 15% fewer letters", LESS,
    "Tied on by Hollin. \"For a friend of the road.\""),
  // (the Bright button: a Common until the owner, 2026-12-13: "a little bit higher than uncommon because it's a really
  // powerful item"; no tier between, so an Uncommon rolled half as often as the others, `weight` 0.5, rollItem)
  it("bright_button", "uncommon", "Bright button", "less", 0.05, "Beaten foes sometimes drop an item", LESS,
    "Off Bo's herald coat. Magpies follow it anywhere.", { weight: 0.5 }),
  // (prototype adv_move_ups, the owner 2026-12-23: "certain items can affect moves". Each sits on one attack, the player's
  // pick: advmoveup.js reads `up`, and lists the ones designed but not made)
  it("lamp_oil", "uncommon", "Lamp oil", "add", 1, "One attack leaves oil on the foe. Fire sets it off", "",
    "The last of the lamplighter's can. It has waited a long time for a flame.", { proto: "adv_move_ups", also: "adv_combos", up: { coat: "oil" }, icon: "tinder_pouch" }),
  it("fish_hook", "uncommon", "Fish hook", "add", 40, "One attack pulls the foes close by in towards the one it hits", "reaches farther each copy",
    "Bent from a letter J. It was never much good for fish.", { proto: "adv_move_ups", up: { pull: true, r: 100 }, icon: "thorn_vest" }),
  it("static_coil", "uncommon", "Static coil", "add", 0.35, "Your hits jump to a second foe close by for 35%", "+35% a copy",
    "A spring from the fort's signal horn. It still crackles."),
  // (prototype adv_status, the owner 2026-12-13: "also add stun effect", and Confused "Both". The stun is the engine's
  // own, guardians half as long; not the Marid stopper, whose held hits always stun, nor a sleep that breaks on a hit)
  it("full_stop", "uncommon", "Full stop", "less", 0.087, "A chance on hit to stun the foe for 1.2 s; guardians half as long", LESS,
    "The last mark in Tuck's ledger. Whatever it lands on, stops.", { proto: "adv_status" }),
  it("jumbled_letters", "uncommon", "Jumbled letters", "add", 2.5, "8% chance on hit to muddle the foe for 2.5 s: it wanders, or attacks another foe", "+1 s a copy",
    "Letters shaken loose from a word. Read them and you forget where you were going.", { proto: "adv_status", more: 1 }),
  // (prototype adv_jump, the owner 2026-12-23: "jumping items that give more jumps". Getting about only: it adds no
  // attack, defence or health, and nothing is paid for a jump)
  it("skipping_stone", "uncommon", "Skipping stone", "add", 1, "One more jump in the air before you land", "one more jump a copy (3 at most)",
    "A flat river stone that never once sank. Throw it and it keeps going.", { proto: "adv_jump", side: true, icon: "pebble_charm" }),
  // The rest of the jump's items (the owner, 2026-12-23, asked which sets to build first: "all three": the jump set,
  // the glide set, the stomp set). They change how a creature gets about and where foes stand, never how hard it
  // hits: none adds attack, defence or health, none pays letters, and none asks whether a card was right. `icon`: an
  // existing icon standing in until the art chat draws its own (the notes' art brief lists them).
  // `side`: it is never rolled as a chest's own item. In the pools, the nine pushed the fight's items out of one roll in
  // five and the simulated runs were lost a tenth more often; so a satchel holds one now and then BESIDE its own item
  // (rollChest, SIDE below), and the carts and shrines never show one.
  it("thistledown_cloak", "uncommon", "Thistledown cloak", "add", 0.5, "Hold Jump in the air to drift: slower down, and up to half as far again", "+25% farther a copy (twice as far at most)",
    "Woven from seed fluff the fog never managed to weigh down.", { proto: "adv_jump", side: true, more: 0.25, icon: "lucky_feather" }),
  it("thunder_clog", "uncommon", "Thunder clog", "add", 40, "Landing from a second jump shoves nearby foes back a step and breaks rocks and crates. No damage", "a wider shove a copy",
    "One wooden shoe from the storm tower's stairs. Nobody ever found the other.", { proto: "adv_jump", side: true, more: 10, icon: "root_boots" }),
  it("lamplighters_wick", "uncommon", "Lamplighter's wick", "add", 4, "Each landing leaves a light for 4 s; a foe standing in it misses its next attack", "+1 s a copy",
    "The lamplighter walked the village every dusk. The wick still wants to.", { proto: "adv_jump", side: true, more: 1, icon: "wanderers_lantern" }),

  // (prototype adv_shops: `shop`, sold at the shuttered stall and found nowhere else, advshop.js. It finds, it never fights.)
  it("jamshids_cup", "uncommon", "Jamshid's cup", "add", 1, "Things you can use give themselves away from twice as far, and secrets nearby show on the small map", "",
    "The old king of the Persian tales looked into his cup and saw the whole world. This one manages about a mile.", { proto: "adv_shops", shop: true, icon: "glass_lantern" }),

  // Legendary (8)
  // (prototype adv_high_ground: the two that come with the hills. Found beside a satchel's own item, as the jump's.)
  it("ivy_mitts", "uncommon", "Ivy mitts", "add", 1, "Jump at a cliff and scramble up it: one level higher", "",
    "Knitted from the ivy on the lighthouse wall. It never once let go.", { proto: "adv_high_ground", side: true, icon: "thorn_vest" }),
  it("wayfarers_rope", "common", "Wayfarers' rope", "add", 32, "A jump that finds no footing lands on the nearest ground within two tiles instead of turning back", "+1 tile a copy",
    "Knotted every arm's length. Each knot is somebody who got home.", { proto: "adv_high_ground", side: true, more: 16, icon: "trail_map" }),
  it("wisp_bottle", "legendary", "Wisp bottle", "add", 1.5, "A jump that ends over water, lava or a fence floats on for up to 1.5 s, as floaters do", "+0.5 s a copy",
    "A wisp that left the fog on its own. It carries you because it likes the view.", { proto: "adv_jump", side: true, more: 0.5, icon: "moth_jar" }),
  it("phoenix_plume", "legendary", "Phoenix plume", "uses", 1, "Once an area, a creature that would faint stays up with 40% health", "one more time an area a copy",
    "Shed by the Phoenix fish of the hot spring, once a century."),
  it("storm_crown", "legendary", "Storm crown", "add", 1.5, "Every 4th hit calls lightning for 150%", "+100% a copy",
    "The watchmen's captain wore it on the tallest tower.", { more: 1 }),
  it("leviathan_scale", "legendary", "Leviathan scale", "add", 0.4, "+40% health; hits smaller than 5% of your health do nothing", "+40% health a copy",
    "One scale of the bay's old guardian. It is warm, like a hand."),
  it("scholars_quill", "legendary", "Scholar's quill", "add", 0.02, "Every flashcard you answer this run: +2% to all stats (up to 30 cards)", "+2% a card a copy",
    "The pen the Collector wrote his first list with. It prefers you."),
  it("twin_shadow", "legendary", "Twin shadow", "add", 0.6, "Each move also fires a shadow copy at 60%", "+30% a copy",
    "A Nasnas's missing half is out there. Is this it?", { more: 0.3 }),
  it("ember_heart", "legendary", "Ember heart", "mult", 2, "Burning foes burn twice as fast", "× 2 again a copy",
    "What's left of an ember tick's coal bed, and still beating."),
  it("seed_of_ages", "legendary", "Seed of ages", "add", 0.015, "In a fight, heal 1.5% a second", "+1% a copy",
    "From the oldest willow at the falls. It has seen everything.", { more: 0.01 }),
  it("moon_halo", "legendary", "Moon halo", "longer", 2, "Once a fight, under 25% health, time slows for 2 s", "1 s longer a copy",
    "Moon lilies close round you like a hand."),

  // Guardian (6): one for each area guardian, dropped by it (15% in place of its Uncommon)
  it("silat_thorn", "guardian", "Si'lat thorn", "add", 1, "Every 8 s, a hit roots the foe for 1 s", "+0.5 s a copy",
    "It calls your name in her voice. Don't answer.", { guardian: "silat" }),
  it("ifrit_cinder", "guardian", "Ifrit cinder", "add", 1, "Held moves leave a patch of fire", "a hotter patch a copy",
    "A crumb of the first flame. It wants to go home to the tower.", { guardian: "ifrit" }),
  it("marid_stopper", "guardian", lamp("Marid stopper", "Lid of the Marid's lamp"), "add", 0.6, "Held hits stun the foe briefly", "+0.3 s a copy",
    lamp("The bottle's stopper. The storm inside is listening.", "The storm inside is still listening."), { guardian: "marid" }),
  it("half_shadow", "guardian", "Half shadow", "add", 1.5, "After a dodge, foes lose sight of you for 1.5 s", "+0.75 s a copy",
    "Half of something, looking for its other half.", { guardian: "nasnas" }),
  it("leviathan_wake", "guardian", "Leviathan wake", "add", 1, "A creature stepping in sends a wave that pushes foes away", "a wider wave a copy",
    "The bay remembers which way is home.", { guardian: "tide_leviathan" }),
  it("geode_core", "guardian", "Geode core", "add", 0.2, "+20% defence; crystal shards throw a share of each hit back", "+20% a copy",
    "The warden's oldest crystal. A word has gone hard inside it.", { guardian: "geode_warden" }),

  // Fog-touched (6): from a Fog altar, where you study one of your own hardest words as a real card (right or wrong).
  // Strong, with a price.
  it("unmoored_shoes", "fog", "Unmoored shoes", "add", 1, "Jumps carry twice as far", "",
    "They forgot the ground. Sometimes they forget to stop.", { price: "You slide a tile on landing", proto: "adv_jump", icon: "quick_sandals" }),
  it("collectors_jar", "fog", "Collector's jar", "add", 0.5, "+50% attack", "+50% a copy",
    "Empty. It wants to be full.", { price: "Battle questions give 3 s, not 5" }),
  it("hollow_bell", "fog", "Hollow bell", "mult", 2, "All healing × 2", "× 2 again a copy",
    "It rings with no sound.", { price: "Ground never heals you" }),
  it("glass_lantern", "fog", "Glass lantern", "mult", 2, "Double damage", "× 2 again a copy",
    "Bright, and very easy to break.", { price: "Half health (halved again a copy)" }),
  it("whispering_map", "fog", "Whispering map", "add", 1, "The whole area shows on the map", "",
    "It tells you everything, and asks a little too much.", { price: "Chests cost 50% more letters" }),
  it("hush_stone", "fog", "Hush stone", "add", 1, "Foes can't use their signature attack", "",
    "A hush moth's egg, cold as a coin.", { price: "Nor can you use your fourth move" }),
  it("unwritten_page", "fog", "Unwritten page", "add", 0.02, "+2% attack for every foe beaten this run", "+2% a foe a copy",
    "Pages fill. So does the fog.", { price: "The fog clock runs 30% faster" }),

  // Echo (4; the Echo of the scarf went with the scarf, 2026-12-13): from the Collector's broken jars (tier 3 and later). Taking one turns every copy of its partner into it.
  it("echo_pebble", "echo", "Echo of the pebble", "add", 0.6, "Every 5th hit does +60%", "+60% a copy",
    "The pebble, remembered wrongly, and better.", { partner: "pebble_charm" }),
  it("echo_feather", "echo", "Echo of the feather", "less", 0.11, "A chance to dodge, and a dodge sends the hit back", LESS,
    "The gull remembered its call, and now it shouts.", { partner: "lucky_feather" }),
  it("echo_kettle", "echo", "Echo of the kettle", "add", 0.02, "After each foe you beat, heal 2% for each foe still in the area", "+2% a copy",
    "The kettle whistles for everyone still out there.", { partner: "kettle" }),
  it("echo_tinder", "echo", "Echo of the tinder", "add", 1, "Held moves always set the foe burning, and burns last 3 × longer", "a hotter burn a copy",
    "One spark, kept a long time.", { partner: "tinder_pouch" }),
];
export const itemById = (id) => ITEMS.find((i) => i.id === id) || null;
export const ITEM_IDS = ITEMS.map((i) => i.id);
/** Prototypes switched on or off by hand (the sims, the tests), over feature(). */
const FORCED = new Map();
export const forceProto = (id, on) => { if (on == null) FORCED.delete(id); else FORCED.set(id, !!on); };
/** Whether item `i` is in play: an item behind a prototype (`proto`) only while it is on. */
const on = (p) => !p || (FORCED.has(p) ? FORCED.get(p) : feature(p));
export const inPlay = (i) => !!i && on(i.proto) && on(i.also); // (`also`: a second prototype it needs, the Lamp oil's chain effects)
/** The items of a tier now in play (the pools, the Item book's pages). */
export const itemsOfTier = (tier) => ITEMS.filter((i) => i.tier === tier && inPlay(i));
/** The Echo that replaces `id`, if any. */
export const echoOf = (id) => ITEMS.find((i) => i.partner === id) || null;

// ---------- relics (decision 10: one at a time, on one small button, with a cooldown) ----------
export const RELICS = [
  { id: "brazier_flask", name: "Brazier flask", cd: 45, text: "Heal 30%", lore: "Hazel fills it with soup, but it works with anything warm." },
  { id: "storm_bottle", name: "Storm bottle", cd: 30, text: "Lightning strikes the nearest foe", lore: "A thunderstorm, corked on the tallest tower." },
  { id: "fog_bell", name: "Fog bell", cd: 90, text: "The fog clears: the whole map shows for 20 s", lore: "Rung from the lighthouse when the fog came in. Nobody heard it." },
  { id: "muffle_whistle", name: "Muffle whistle", cd: 40, text: "A Muffle drops you a letter capsule", lore: "Blow it, and somebody small comes running with a few letters." },
  { id: "hourglass", name: "Hourglass", cd: 120, text: "The fog clock slows for 20 s", lore: "Lou's sand-glass. He says the sand runs slower when you're not looking." },
  { id: "rope", name: "Rope", cd: 60, text: "Walk out of a fight that is going badly", lore: "Every Wayfarer ties one on. You never know which way home is." },
  // (prototype adv_jump, the glide set: in no pool and not in the Item book while it is off)
  { id: "wayfarers_whistle", name: "Wayfarer's whistle", cd: 12, text: "Dash a short way the way you are walking, over a gap as a jump goes", lore: "One short note, and your feet go where the sound went.",
    proto: "adv_jump", icon: "muffle_whistle" },
];
/** The relics now in play (one behind a prototype only while it is on). */
export const relicsInPlay = () => RELICS.filter(inPlay);
/** The picture that stands for an item or a relic: its own id, or the existing one standing in until its own is drawn. */
export const iconOf = (id) => { const x = itemById(id) || RELICS.find((r) => r.id === id); return x && x.icon ? x.icon : id; };
export const relicById = (id) => RELICS.find((r) => r.id === id) || null;
export const RELIC_IDS = RELICS.map((r) => r.id);

// ---------- how copies stack ----------
const copiesOf = (items, id) => Math.max(0, Math.floor(Number(items && items[id]) || 0));
/** What `copies` of an item add up to, by its stacking rule (0 for none; 1 for a "mult" item with none). */
export function stacked(item, copies) {
  const k = Math.max(0, Math.floor(Number(copies) || 0));
  if (!item) return 0;
  if (!k) return item.stack === "mult" ? 1 : 0;
  switch (item.stack) {
    case "add": return item.n + (item.more != null ? item.more : item.n) * (k - 1);
    case "less": return 1 - 1 / (1 + item.n * k);
    case "mult": return item.n ** k;
    case "fewer": return Math.max(2, item.n - (k - 1));
    case "uses": return item.n * k;
    case "longer": return item.n + (item.n / 2) * (k - 1);
    default: return 0;
  }
}
/** The value of item `id` in `items` ({id: copies}). */
export const amount = (items, id) => stacked(itemById(id), copiesOf(items, id));
const has = (items, id) => copiesOf(items, id) > 0;

/**
 * One more copy of `id` in `items` (changed in place; returns the id that was added, which for a partner of an Echo
 * held is the Echo). Taking an Echo turns every copy of its partner into it, as RoR2's void items do.
 */
export function addItem(items, id) {
  const item = itemById(id);
  if (!item || !items) return null;
  let take = id;
  if (item.partner) { // an Echo: its partner's copies become it
    const p = copiesOf(items, item.partner);
    if (p) { items[id] = copiesOf(items, id) + p; delete items[item.partner]; }
  } else {
    const e = echoOf(id);
    if (e && has(items, e.id)) take = e.id; // the Echo held already: a partner picked up becomes it too
  }
  items[take] = copiesOf(items, take) + 1;
  return take;
}
/** Jamshid's cup held: things show their tells from twice as far (advworldtells.js; prototype adv_shops). */
export const farSight = (items) => has(items, "jamshids_cup");
/** Every copy in `items`, counted. */
export const itemCount = (items) => Object.values(items || {}).reduce((s, n) => s + (Math.floor(Number(n)) || 0), 0);

// ---------- chests and drops ----------
/** The odds of each tier in each chest (the plan's 6.4; RoR2's small and large chests). */
export const CHESTS = {
  satchel: { common: 0.79, uncommon: 0.2, legendary: 0.01 },
  big: { uncommon: 0.8, legendary: 0.2 },
  vault: { legendary: 1 },
  shrine: { uncommon: 1 },
  cart: { common: 0.79, uncommon: 0.2, legendary: 0.01 },   // the Muffle cart, 25 letters (a satchel's odds)
  cart_big: { uncommon: 0.8, legendary: 0.2 },               // the Muffle cart, 50 letters (a big chest's odds)
  drop: { common: 1 }, // a foe's drop (the Bright button)
};
/** One item of `tier` (or, with `rand` and no tier, a Common), each as likely as its `weight` (1 unless set: the Bright
 * button 0.5); `skip` ids are left out when it can. With every weight 1 it picks as it always has (the same item for the
 * same draw). */
export function rollItem(rand = Math.random, tier = "common", skip = []) {
  const own = itemsOfTier(tier).filter((i) => !i.side && !i.shop); // (a `side` item is found beside a chest's own, never as it: rollSide)
  let pool = own.filter((i) => !skip.includes(i.id));
  if (!pool.length) pool = own;
  const w = (i) => (i.weight == null ? 1 : i.weight);
  let r = rand() * pool.reduce((s, i) => s + w(i), 0);
  for (const i of pool) { r -= w(i); if (r < 0) return i.id; }
  return pool[pool.length - 1].id;
}
/** The tier a chest of `kind` gives, by its odds. */
export function rollTier(kind = "satchel", rand = Math.random) {
  const odds = CHESTS[kind] || CHESTS.satchel;
  let r = rand();
  for (const [tier, p] of Object.entries(odds)) { if (r < p) return tier; r -= p; }
  return Object.keys(odds)[0];
}
/** What a chest of `kind` holds: a list of item ids (a satchel sometimes two, with the Wayfarer's pack). An Echo
 * partner rolled while its Echo is held comes out as the partner: addItem turns it. */
export function rollChest(kind = "satchel", rand = Math.random, items = {}) {
  const out = [rollItem(rand, rollTier(kind, rand))];
  if (kind === "satchel" && rand() < amount(items, "wayfarers_pack")) out.push(rollItem(rand, rollTier(kind, rand)));
  if (kind === "satchel" && sideItems().length && rand() < SIDE.chance) out.push(rollSide(rand)); // (prototype adv_jump: one of the jump's items beside it; off, no draw is made)
  return out;
}
/** The `side` items now in play (the jump's, prototype adv_jump): found beside a satchel's own item, `chance` of the
 * time, of a tier by `tiers`. */
export const SIDE = { chance: 0.15, tiers: { common: 0.6, uncommon: 0.35, legendary: 0.05 } };
export const sideItems = () => ITEMS.filter((i) => i.side && inPlay(i));
export function rollSide(rand = Math.random) {
  const all = sideItems();
  let r = rand(), tier = "common";
  for (const [t, p] of Object.entries(SIDE.tiers)) { if (r < p) { tier = t; break; } r -= p; }
  const pool = all.filter((i) => i.tier === tier);
  const from = pool.length ? pool : all;
  return from[Math.min(from.length - 1, Math.floor(rand() * from.length))].id;
}
/** What a chest that lets you pick shows (the plan's 6.4): `n` different items, all of one tier rolled once by the
 * kind's odds, so the pick is between equals (RoR2's multishop). "cart" / "cart_big" for the Muffle cart, "shrine" for
 * the Word shrine (3 Uncommons). The player takes one; the rest are gone. */
export function rollOffer(kind = "cart", rand = Math.random, n = 3) {
  const tier = rollTier(kind, rand), out = [];
  for (let k = 0; k < n; k++) out.push(rollItem(rand, tier, out));
  return out;
}
/** The guardian's item: its own Guardian item 15% of the time, else an Uncommon (RoR2's teleporter boss). */
export const GUARDIAN_ITEM_CHANCE = 0.15;
export function guardianDrop(boss, rand = Math.random) {
  const own = ITEMS.find((i) => i.tier === "guardian" && i.guardian === boss);
  if (own && rand() < GUARDIAN_ITEM_CHANCE) return own.id;
  return rollItem(rand, "uncommon");
}
/** A secret's prize satchel holds a relic this share of the time (prototype adv_finds; the plan 6.4 "inside: a relic"). */
export const SECRET_RELIC = 1 / 3;
/** A Fog altar's item (the plan's 6.4: one of your own hardest words studied as a real card pays for it). */
export const rollFogTouched = (rand = Math.random) => rollItem(rand, "fog");
/** A broken jar's Echo (tier 3 and later): one whose partner is held if there is one, so it has something to turn. */
export function rollEcho(rand = Math.random, items = {}) {
  const pool = itemsOfTier("echo");
  const held = pool.filter((e) => has(items, e.partner));
  const from = held.length ? held : pool;
  return from[Math.min(from.length - 1, Math.floor(rand() * from.length))].id;
}
export const rollRelic = (rand = Math.random, skip = null) => {
  const pool = RELICS.filter((r) => inPlay(r) && r.id !== skip);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))].id;
};
/** The chance a beaten foe drops a Common (the Bright button). */
export const dropChance = (items) => amount(items, "bright_button");

// ---------- the per-area state the hooks keep ----------
/** A fresh state for one area (Phoenix plume's uses are counted per area; the others per fight or by the clock). */
export function newItemState() {
  return { hits: 0, glyphs: 0, phoenix: 0, halo: false, lastHurt: -99, thornAt: -99, buffUntil: 0, buffAtk: 0, buffSpd: 0,
           secondWind: false, relic: null, relicAt: -999, fights: 0 };
}
/** A new foe engaged: the once-a-fight items are ready again; Wanderer's lantern brings a letter capsule. */
export function newFight(st, items) {
  st.halo = false;
  st.fights++;
  const fx = [];
  if (has(items, "wanderers_lantern")) fx.push({ do: "capsule" });
  return fx;
}

// ---------- stats ----------
/**
 * A creature's numbers with the run's stat items, from its own numbers at the area's start (`base`: {max, atk, def,
 * spd}). `run`: {cards (real cards answered this run), beaten (foes beaten this run, {kind: n})}.
 */
export function applyItems(base, items, run = {}) {
  const quill = amount(items, "scholars_quill") * Math.min(30, Math.max(0, Math.floor(Number(run.cards) || 0)));
  const beaten = Object.values(run.beaten || {}).reduce((s, n) => s + (Number(n) || 0), 0);
  const glass = amount(items, "glass_lantern");
  const max = Math.round(base.max * (1 + amount(items, "thick_hide") + amount(items, "leviathan_scale") + quill) / glass);
  const atk = base.atk * (1 + amount(items, "pebble_charm") + amount(items, "collectors_jar") + amount(items, "unwritten_page") * beaten + quill) * glass;
  const def = base.def * (1 + amount(items, "geode_core") + quill);
  // Quick sandals: +7% of the walk itself a copy, as its text says. The walk is livebattle.js speedOf, (60 + 2.5 x
  // the speed number): turned round here, so the walk comes out x (1 + 7% a copy). (Until 2026-12-23 the sandals added
  // 7% to the speed number instead, which is only about 3% of the walk.)
  const sandals = amount(items, "quick_sandals"), own = base.spd * (1 + quill);
  const spd = sandals ? ((60 + 2.5 * own) * (1 + sandals) - 60) / 2.5 : own;
  return { max: Math.max(1, max), atk, def, spd };
}
/** The numbers this moment: Root boots while standing still 1 s, Herald's horn's burst after a win. */
export function liveStats(st, items, stats, { time = 0, still = 0 } = {}) {
  const buff = time < st.buffUntil;
  return {
    atk: stats.atk * (1 + (buff ? st.buffAtk : 0)),
    def: stats.def * (1 + (still >= 1 ? amount(items, "root_boots") : 0)),
    spd: stats.spd * (1 + (buff ? st.buffSpd : 0)),
  };
}

// ---------- the multipliers ----------
/** Move cooldowns run at this (Cooling leaf). */
export const cdMult = (items) => amount(items, "cooling_leaf");
/** A held (heavy) move's hold time × this (the Whetstone). */
export const holdMult = (items) => 1 - amount(items, "whetstone");
/** Seconds to answer a battle question (5, or 3 with the Collector's jar). */
export const quizSeconds = (items, base = 5) => (has(items, "collectors_jar") ? 3 : base);
/** Foes' warnings × this in the card fights (prototype "adv_cards"): there is no question clock for the Collector's jar to
 * shorten, so its price is foes' warnings 20% shorter. */
export const warnMult = (items) => (has(items, "collectors_jar") ? 0.8 : 1);
/** What an item's card says in the card fights (prototype "adv_cards"), where it differs: answering, not being right. */
export const CARD_FIGHT_TEXT = {
  glyph_chalk: { text: "Every card you answer draws a glyph; 5 make your next move a free held one" },
  collectors_jar: { price: "Foes' warnings are 20% shorter" },
};
/** A chest's price in letters × this (Bargain ribbon less, Whispering map more). */
export const costMult = (items) => (1 - amount(items, "bargain_ribbon")) * 1.5 ** copiesOf(items, "whispering_map");
/** How much the map shows: 0 nothing more, 1 satchels and the Waystone, 2 the foes too, 3 the whole area. */
export const mapLevel = (items) => (has(items, "whispering_map") ? 3 : Math.min(2, copiesOf(items, "trail_map") + (copiesOf(items, "fog_lantern") >= 2 ? 1 : 0)));
/** Satchels show the item inside before they are opened (Fog lantern). */
export const seesInside = (items) => has(items, "fog_lantern");
/** Healing from `from` ("ground": moss rings and fairy rings; anything else: items, relics) × this. */
export function healMult(items, from = "item") {
  if (from === "ground" && has(items, "hollow_bell")) return 0;
  return amount(items, "hollow_bell") * (from === "ground" ? amount(items, "spring_water") : 1);
}
/** Burning ground (fire patches, lava) hurts the player's creature × this (Spring water). */
export const groundHurtMult = (items) => 1 / amount(items, "spring_water");
/** The fog clock runs at this (the Unwritten page: 30% faster a copy). */
export const clockMult = (items) => 1.3 ** copiesOf(items, "unwritten_page");
/** Neither side may use its fourth ("other") move (the Hush stone; foes lose their signature attack). */
export const hushed = (items) => has(items, "hush_stone");
/** Jumps in the air after the first, before landing (prototype adv_jump): one for each Skipping stone, three at most. */
export const EXTRA_JUMPS_MAX = 3;
export const extraJumps = (items) => Math.min(EXTRA_JUMPS_MAX, copiesOf(items, "skipping_stone"));
// The jump's other items (prototype adv_jump). Each is read by advbattle.js's jump; none touches a fight's numbers.
/** A jump's length × this: Springy moss (15% a copy, 45% at most), doubled by the Unmoored shoes. */
export const MOSS_MAX = 0.45;
export const jumpLenMult = (items) => (1 + Math.min(MOSS_MAX, amount(items, "springy_moss"))) * (has(items, "unmoored_shoes") ? 2 : 1);
/** The Unmoored shoes' price: px it slides on, the way it jumped, as it lands (a tile). */
export const landSlide = (items) => (has(items, "unmoored_shoes") ? 16 : 0);
/** Landing bell: seconds of quicker walking after a landing, and how much quicker. */
export const BELL_WALK = 0.2;
export const bellSeconds = (items) => amount(items, "landing_bell");
/** Tailwind ribbon: how much quicker it walks while no foe is after it (10% a copy, 30% at most). */
export const TAILWIND_MAX = 0.3;
export const tailwind = (items) => Math.min(TAILWIND_MAX, amount(items, "tailwind_ribbon"));
/** Thistledown cloak: how much farther a held jump drifts, as a share of the jump (0: no cloak; 1 at most). */
export const driftMore = (items) => Math.min(1, amount(items, "thistledown_cloak"));
/** Ivy mitts (prototype adv_high_ground): how many levels up a jump may climb. */
export const climbLevels = (items) => (has(items, "ivy_mitts") ? 1 : 0);
/** Wayfarers' rope: how near (px) a footing must be for a jump with none under it to land there (0: no rope). */
export const ropeReach = (items) => Math.min(64, amount(items, "wayfarers_rope"));
/** Wisp bottle: seconds a jump that ends with no footing floats on. */
export const floatSeconds = (items) => amount(items, "wisp_bottle");
/** The Wayfarer's whistle's dash, px. */
export const DASH_LEN = 80;
/** A landing's fx (not the turn back from a gap too wide): the Lamplighter's wick leaves a light; the Thunder clog,
 * landing from a second jump or a later one, shoves the foes near. `n`: which jump of this time in the air.
 * The light (the owner, 2026-12-23): a foe standing in it is dazzled and misses its next attack, once a foe a light and
 * never a guardian; `rest`: the seconds after that miss before any light dazzles the same foe again. */
export const LIGHT = { r: 38, most: 6, rest: 6 };
export const SHOVE_PX = 20;
export function onLand(items, { n = 1, back = false, dash = false } = {}) {
  if (back) return [];
  const fx = [];
  if (has(items, "lamplighters_wick")) fx.push({ do: "light", s: amount(items, "lamplighters_wick"), r: LIGHT.r });
  if (has(items, "thunder_clog") && n >= 2 && !dash) fx.push({ do: "shove", r: amount(items, "thunder_clog"), push: SHOVE_PX });
  return fx;
}
/** A burn's damage a second × this (Ember heart), and how long it lasts (3 s, × 3 with the Echo of the tinder). */
export const burnMult = (items) => amount(items, "ember_heart");
export const burnSeconds = (items) => (has(items, "echo_tinder") ? 9 : 3);

/** Full stop's stun, seconds (the engine halves it on a guardian), and Jumbled letters' chance a hit (prototype adv_status). */
export const FULL_STOP_S = 1.2;
export const JUMBLE_CHANCE = 0.08;

// ---------- the hooks ----------
/**
 * A hit of the player's lands on a foe. `dmg` the hit's damage, `heavy` a held move, `atk` the creature's attack now,
 * `time` the battle clock. Returns {dmg, fx}.
 */
export function onHit(st, items, { dmg = 0, heavy = false, atk = 10, time = 0, rand = Math.random } = {}) {
  const fx = [];
  let d = dmg * (1 + amount(items, "ink_drop"));
  st.hits++;
  if (has(items, "echo_pebble") && st.hits % 5 === 0) d *= 1 + amount(items, "echo_pebble");
  // burning: by chance (the Tinder pouch), or every held move (its Echo)
  const burnDps = Math.max(1, atk * 0.2) * burnMult(items) * (has(items, "echo_tinder") ? copiesOf(items, "echo_tinder") : 1);
  if ((has(items, "echo_tinder") && heavy) || (!has(items, "echo_tinder") && rand() < amount(items, "tinder_pouch"))) fx.push({ do: "burn", s: burnSeconds(items), dps: burnDps });
  if (heavy && has(items, "echo_bell")) fx.push({ do: "ring", after: 0.5, dmg: d * amount(items, "echo_bell") });
  if (has(items, "storm_crown") && st.hits % 4 === 0) fx.push({ do: "bolt", dmg: atk * amount(items, "storm_crown") });
  if (has(items, "twin_shadow")) fx.push({ do: "copy", after: 0.15, dmg: d * amount(items, "twin_shadow") });
  if (has(items, "static_coil")) fx.push({ do: "arc", dmg: d * amount(items, "static_coil"), r: 110 });
  if (has(items, "silat_thorn") && time - st.thornAt >= 8) { st.thornAt = time; fx.push({ do: "root", s: 1 + 0.5 * (copiesOf(items, "silat_thorn") - 1) }); }
  if (heavy && has(items, "marid_stopper")) fx.push({ do: "stun", s: amount(items, "marid_stopper") });
  if (has(items, "full_stop") && rand() < amount(items, "full_stop")) fx.push({ do: "stun", s: FULL_STOP_S }); // (prototype adv_status)
  if (has(items, "jumbled_letters") && rand() < JUMBLE_CHANCE) fx.push({ do: "confuse", s: amount(items, "jumbled_letters") });
  if (heavy && has(items, "ifrit_cinder")) fx.push({ do: "patch", s: 4, r: 22, dps: atk * 0.25 * copiesOf(items, "ifrit_cinder") });
  return { dmg: d, fx };
}

/**
 * A foe's hit is about to land on the player's creature (after the energy shield, which items never touch). `hp` and
 * `max` the creature's now. Returns {dmg, dodged, fx}: dmg 0 with dodged means it missed.
 */
export function onHurt(st, items, { dmg = 0, hp = 1, max = 1, time = 0, rand = Math.random } = {}) {
  const fx = [];
  st.lastHurt = time;
  const dodge = amount(items, "lucky_feather") + amount(items, "echo_feather") * (1 - amount(items, "lucky_feather"));
  if (dodge > 0 && rand() < dodge) {
    if (has(items, "echo_feather")) fx.push({ do: "reflect", dmg });
    if (has(items, "half_shadow")) fx.push({ do: "unseen", s: amount(items, "half_shadow") });
    return { dmg: 0, dodged: true, fx };
  }
  let d = dmg;
  if (has(items, "leviathan_scale") && d < max * 0.05) return { dmg: 0, dodged: false, shrugged: true, fx };
  const back = amount(items, "thorn_vest") + (has(items, "geode_core") ? 0.1 * copiesOf(items, "geode_core") : 0);
  if (back > 0) fx.push({ do: "reflect", dmg: d * back });
  if (hp - d <= 0 && st.phoenix < amount(items, "phoenix_plume")) { st.phoenix++; fx.push({ do: "revive", hp: 0.4 }); return { dmg: 0, dodged: false, fx }; }
  if (!st.halo && has(items, "moon_halo") && (hp - d) / max < 0.25) { st.halo = true; fx.push({ do: "slow_time", s: amount(items, "moon_halo") }); }
  return { dmg: d, dodged: false, fx };
}

/** A foe beaten. `left` foes still awake in the area (the Echo of the kettle). Returns the fx (heal, buff). */
export function onWin(st, items, { time = 0, left = 0 } = {}) {
  const fx = [];
  const heal = amount(items, "kettle") + amount(items, "echo_kettle") * Math.max(0, left);
  if (heal > 0) fx.push({ do: "heal", frac: heal * healMult(items) });
  if (has(items, "heralds_horn")) {
    st.buffUntil = time + amount(items, "heralds_horn");
    st.buffAtk = st.buffSpd = 0.25;
    fx.push({ do: "buff", atk: 0.25, spd: 0.25, s: amount(items, "heralds_horn") });
  }
  return fx;
}
/** A creature of the player's swapped in (`max` its health). */
export function onSwap(st, items, { max = 1 } = {}) {
  const fx = [];
  let shield = amount(items, "tide_shell");
  if (st.secondWind) { shield += amount(items, "second_wind"); st.secondWind = false; }
  if (shield > 0) fx.push({ do: "shield", hp: max * shield, s: 4 });
  if (has(items, "leviathan_wake")) fx.push({ do: "wave", r: 60 + 20 * (copiesOf(items, "leviathan_wake") - 1), push: 60, slow: 2 });
  return fx;
}
/** A creature of the player's fainted: the next to come in gets Second wind's shield. */
export function onFaint(st, items) { if (has(items, "second_wind")) st.secondWind = true; return []; }
/** Loose letters picked up: the Moth jar heals. */
export const onLetters = (items) => (has(items, "moth_jar") ? [{ do: "heal", frac: amount(items, "moth_jar") * healMult(items) }] : []);
/** A letter capsule opened: Wanderer's lantern heals. */
export const onCapsule = (items) => (has(items, "wanderers_lantern") ? [{ do: "heal", frac: amount(items, "wanderers_lantern") * healMult(items) }] : []);
/** A battle question answered (the game's own words, not real cards): Glyph chalk draws a glyph for each right one.
 * In the card fights (prototype "adv_cards") every card answered draws one, remembered or not (`any`). */
export function onAnswer(st, items, { right = false, any = false } = {}) {
  if (!has(items, "glyph_chalk") || !(right || any)) return [];
  st.glyphs++;
  if (st.glyphs >= amount(items, "glyph_chalk")) { st.glyphs = 0; return [{ do: "heavy" }]; }
  return [];
}
/** Every moment of play: Seed of ages heals while a foe is engaged. Returns the share of health to heal now. */
export function tickHeal(items, { dt = 0, fighting = false } = {}) {
  return fighting ? amount(items, "seed_of_ages") * dt * healMult(items) : 0;
}
/** Glyph chalk's glyphs drawn so far, and how many make a free held move (for the screen). */
export const glyphs = (st, items) => (has(items, "glyph_chalk") ? { got: st.glyphs, need: amount(items, "glyph_chalk") } : null);

// ---------- relics ----------
/** Carry relic `id` (one at a time: a new one takes the old one's place, as RoR2's equipment). Returns the old one. */
export function takeRelic(st, id, time = 0) {
  if (!relicById(id)) return st.relic;
  const old = st.relic;
  st.relic = id;
  st.relicAt = Math.min(st.relicAt, time - relicById(id).cd); // (a new relic is ready at once)
  return old;
}
/** Seconds until the relic can be used again (0: ready; null: no relic). */
export const relicWait = (st, time = 0) => (st.relic ? Math.max(0, st.relicAt + relicById(st.relic).cd - time) : null);
/** Use the relic: its fx, or [] while it cools down. `atk` the creature's attack now (the Storm bottle). */
export function useRelic(st, time = 0, { atk = 10 } = {}) {
  if (!st.relic || relicWait(st, time) > 0) return [];
  st.relicAt = time;
  switch (st.relic) {
    case "brazier_flask": return [{ do: "heal", frac: 0.3 }];
    case "storm_bottle": return [{ do: "bolt", dmg: atk * 2.5, nearest: true }];
    case "fog_bell": return [{ do: "reveal", s: 20 }];
    case "muffle_whistle": return [{ do: "capsule" }];
    case "hourglass": return [{ do: "clock", mult: 0.25, s: 20 }];
    case "rope": return [{ do: "flee" }, { do: "unseen", s: 4 }];
    case "wayfarers_whistle": return [{ do: "dash", len: DASH_LEN }];
    default: return [];
  }
}

// ---------- the card ----------
/** What an item's card says (English: the screen passes each line through t(); `per` with `perArgs`). */
export function cardOf(id, { cards = false } = {}) {
  const found = itemById(id) || relicById(id);
  const item = found && cards && CARD_FIGHT_TEXT[id] ? { ...found, ...CARD_FIGHT_TEXT[id] } : found;
  if (!item) return null;
  const tier = item.tier ? TIERS[item.tier] : null;
  // (a "less" item's line shows what 1, 2 and 3 copies give, worked out from its own number, so tuning keeps it true)
  const perArgs = item.stack === "less" ? [1, 2, 3].map((k) => String(Math.round(100 * (1 - 1 / (1 + item.n * k))))) : [];
  return { id, name: item.name, text: said(item.text), per: item.per || "", perArgs, price: item.price || "", lore: item.lore, tier: item.tier || "relic",
           tierName: tier ? tier.name : "Relic", colour: tier ? tier.colour : "#30e1b9", partner: item.partner ? itemById(item.partner).name : "" };
}

/** What a run carries, as rows for the bag popup (advbag-ui.js, prototype "adv_bag"): the relic first, then the items
 *  in the order the run found them, each with its count and its card. Unknown ids and empty counts are left out. */
export function bagRows(items = {}, relic = null) {
  const rows = [];
  const rl = relic ? relicById(relic) : null;
  if (rl) rows.push({ id: rl.id, n: 1, relic: true, card: cardOf(rl.id) });
  for (const [id, n] of Object.entries(items || {})) {
    if (!itemById(id) || !(n > 0)) continue;
    rows.push({ id, n, relic: false, card: cardOf(id) });
  }
  return rows;
}
