// Adventure mode's foes (prototype "adventure"; game/ADVENTURE-PLAN.md sections 6.5 and 6.6). No screen code.
//
// Two families (the owner's pick 14 A): the Collector's makings (made of stolen letters: beaten, they come apart into
// loose letters) and each area's fog-muddled locals (beaten, the fog leaves them and they run home). Nobody is killed.
// Every foe has one plain hit and one signature attack, and every attack warns first with a shape on the ground (the
// raids' danger zones), then lands, and there is always a way out (the plan's rule, after Risk of Rain 2).
//
// The moves here are foe-only: they live in this table, never in data.js MOVES, so no creature can learn, buy, be
// gifted or arrive holding one (tests/js/adventure.test.mjs checks it), as raid.js keeps BOSS_MOVES.

/** One foe move: what it hits for (`power`, as a raid boss move's), its shape on the ground, its warning in seconds,
 * and what follows it: "hop" (the foe lands where it hit), "roll" (it rolls along its line, dizzy if it meets a
 * wall), "puddle" (an ink puddle stays and slows), "fan" (three narrow lines), "heal" (a ring that heals foes). */
const fm = (id, name, element, power, zone, opts = {}) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, ...opts });

export const FOE_MOVES = [
  // the Collector's makings
  fm("blot_hop", "Blot Hop", "dusk", 26, { kind: "circle", r: 18 }, { warn: 0.6, after: "hop", puddle: 2, text: "It crouches, hops onto you and leaves an ink puddle that slows. Step aside." }),
  fm("ink_nip", "Ink Nip", "dusk", 18, { kind: "circle", r: 14, at: "front" }, { warn: 0.6, text: "A quick bite in front of it." }),
  fm("paper_cuts", "Paper Cuts", "dusk", 20, { kind: "line", w: 8, len: 170 }, { warn: 1.2, after: "fan", text: "Its edges glow while it aims, then three paper darts fly in a narrow fan. Trees and walls block them." }),
  // Willow falls: the garden nobody tends
  fm("thorn_roll", "Thorn Roll", "grove", 34, { kind: "line", w: 22, len: 190 }, { warn: 1.2, after: "roll", text: "It scrapes and lowers its head, then rolls as a thorn ball in a straight line. Sidestep: it is dizzy if it hits a tree." }),
  fm("bramble_jab", "Bramble Jab", "grove", 20, { kind: "circle", r: 15, at: "front" }, { warn: 0.6, text: "A jab of thorns in front of it." }),
  fm("moss_ring", "Moss Ring", "grove", 0, { kind: "circle", r: 46, at: "self" }, { warn: 1.4, after: "heal", heal: 8, text: "It plants itself and grows a ring of moss that heals the foes in it. Beat it first." }),
  fm("spore_puff", "Spore Puff", "grove", 18, { kind: "circle", r: 22, at: "target" }, { warn: 1, then: "slow", text: "A puff of spores lands where you stand." }),
  fm("lily_leap", "Lily Leap", "tide", 30, { kind: "circle", r: 24, at: "target" }, { warn: 0.8, after: "hop", text: "It croaks, a splash mark shows where it will land, then it leaps. Leave the mark." }),
  fm("tongue_flick", "Tongue Flick", "tide", 16, { kind: "line", w: 10, len: 70 }, { warn: 0.6, text: "Its tongue flicks out in a short line." }),
];
export const foeMove = (id) => FOE_MOVES.find((m) => m.id === id) || null;
export const isFoeMove = (id) => FOE_MOVES.some((m) => m.id === id);

/**
 * The foes. `size`: the drawn frame in px (32 small, 48 medium); stats as a creature's (a wild creature has about
 * 90-105 health, 20 attack and defence); `speed` a share of a creature's walking speed; `reach` how close it comes
 * before it attacks; `keep` a distance it likes to hold (a ranged foe backs off); `moves` [plain hit, signature];
 * `every` seconds between its attacks; `letters` what it drops (before the fog scales it); `look` its zones' colours
 * (Resurrect 64). `role` is how it moves: chase, kite, plant or leap.
 */
export const FOES = {
  inkling: { name: "Inkling", family: "making", area: null, element: "dusk", size: 32, hp: 48, atk: 14, def: 12, spd: 22, speed: 0.95,
    role: "chase", reach: 46, keep: 0, moves: ["ink_nip", "blot_hop"], every: 2.2, letters: 12, look: { fill: "#45293f", hi: "#a884f3" },
    story: "The first thing the Collector ever made: a drop of the ink he writes his lists in, given legs." },
  page_wisp: { name: "Page wisp", family: "making", area: null, element: "dusk", size: 32, hp: 38, atk: 15, def: 10, spd: 20, speed: 0.8, fly: true,
    role: "kite", reach: 170, keep: 110, moves: ["paper_cuts", "paper_cuts"], every: 3, letters: 12, look: { fill: "#625565", hi: "#c7dcd0" },
    story: "A page torn from a Muffle storybook, folded into a bird by the fog. A few faded letters are still on its wings." },
  thornhog: { name: "Thornhog", family: "local", area: "willow", element: "grove", size: 32, hp: 70, atk: 16, def: 16, spd: 18, speed: 0.75,
    role: "chase", reach: 170, keep: 0, moves: ["bramble_jab", "thorn_roll"], every: 3.2, letters: 8, look: { fill: "#4c3e24", hi: "#a2a947" },
    story: "Hedgehogs that kept the willows' roots clear. Muddled, they curl up and roll, growing brambles as they go." },
  puffcap: { name: "Puffcap", family: "local", area: "willow", element: "grove", size: 32, hp: 60, atk: 13, def: 14, spd: 14, speed: 0.55,
    role: "plant", reach: 120, keep: 70, moves: ["spore_puff", "moss_ring"], every: 3.4, letters: 8, look: { fill: "#165a4c", hi: "#91db69" },
    story: "Walking mushrooms that grow where the falls' spray lands. They kept the moss soft for travellers." },
  lily_leaper: { name: "Lily leaper", family: "local", area: "willow", element: "tide", size: 32, hp: 56, atk: 16, def: 13, spd: 22, speed: 0.85,
    role: "leap", reach: 150, keep: 50, moves: ["tongue_flick", "lily_leap"], every: 2.8, letters: 8, look: { fill: "#0b5e65", hi: "#8ff8e2" },
    story: "Frogs that sang the falls' name every dusk. With the name gone, they only croak and jump." },
};
export const FOE_IDS = Object.keys(FOES);

/** The guardian at each area's Waystone: a raid boss's art and moves (raid.js), at a guardian's strength. */
export const GUARDIANS = {
  willow: { boss: "silat", name: "The Si'lat", element: "grove", hp: 950, atk: 19, def: 18, spd: 16, speed: 0.6, size: 96, reach: 140,
    moves: ["thorn_lash", "bramble_snare", "borrowed_voice", "thicket_ring"], every: 2.6, letters: 60 },
};

/** Each area's own foe pool (its 3 locals and the makings), with how often each is picked; makings come more often as
 * the fog thickens (the plan, 6.5 "Mixing"). */
export const AREA_FOES = {
  willow: { locals: ["thornhog", "puffcap", "lily_leaper"], makings: ["inkling", "page_wisp"] },
};
/** The share of makings in the foe director's picks at fog `fog` (1 at the start): a quarter, rising to about half. */
export const makingShare = (fog) => Math.min(0.55, 0.25 + 0.12 * Math.max(0, fog - 1));
/** What a foe costs the foe director (RoR2's credit costs): bigger and tougher costs more. */
export const foeCost = (id) => { const f = FOES[id]; return f ? Math.round(6 + f.hp / 6) : 99; };
