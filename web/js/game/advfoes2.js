// Adventure's second set of foes (prototype "adv_foes_new"; the owner, 2026-12-23: "a lot more variety of enemies ...
// close range enemies, medium range enemies, far range enemies ... scaling in difficulty. Some are going to be native to
// only some of the new places"). Their rows, attacks and behaviour; no screen code, and nothing imported from
// advbattle.js, advfoes.js or advfoemoves.js, which take these tables in. The whole roster, built and not, is in the
// notes (adventure-big-foes.md); a row here is a built one. Off, no foe here ever comes.
//
// Built: the Cliff golem (the red canyon; "rock golems, like sandstone golem things", the owner). Close and sturdy.
//   Who it is: the stonecutters cut helpers from the canyon wall and taught them one word, "carry". The fog took the
//   word. They lie back in the wall they were cut from, and stand up at whoever walks past.
//   What makes you move differently: IT IS ITS OWN STONE. Asleep it is part of the cliff's foot. Its two great arms are
//   its armour and its only throw: from a distance it pulls an arm off and lobs it. Armless it is quicker but soft. The
//   arm lies where it fell and the golem goes back to put it on again: stand on the arm and it can't.
//   As a run goes on (the Haze, or a crown): beaten, it breaks into two Chips that come at you.

/** NAMES, the only place they are written ("El Testigo" is the owner's own pick; Cantero, stonemason, and Canto, a piece of stone and also a song, are the naming helper's) (the owner, 2026-12-23: names of foes, bosses and places come from the
 * mythology and real culture of the app's languages, "never literal"). The naming helper's answer (names-cultural.md in
 * the notes) goes here and nowhere else: the rows, the health bars, the Field guide and "... has come!" all read these. */
export const NAMES2 = { cliff_golem: "Cantero", golem_chip: "Canto", witness: "El Testigo" };
/** Names are never translated; a name's meaning is, and is said once, when its owner comes. */
export const MEANS2 = { witness: "the witness", cliff_golem: "the stonemason", golem_chip: "a piece of stone, or a song" };

/** The numbers that may still move, in one place. `hits` is in the contracts' own measure (adventure-contracts.md 2):
 * the player's free attacks to its worn line, today its ordinary attacks to fall; health follows from it. */
export const GOLEM = {
  hits: 3, armour: 0.14,        // each arm still on takes this much off every hit (two on: about 4 hits in all)
  armless: 1.45,                // its walk without arms, times its own
  throwFrom: 92, throwTo: 190,  // px: it throws at a creature this far off
  regrow: 2.6,                  // s after a throw before it goes for its arm
  guardR: 30,                   // px: standing this close to the arm keeps it from being picked up
  chipsFrom: 1.66,              // the fog from which a beaten one breaks into Chips (the Haze's third stage, as crowns)
};
/** Which foes come in which area, and what share of that area's own foes they take. */
export const NATIVES = {
  wells: { kinds: ["cliff_golem"], share: 0.34 },
  canyon: { kinds: ["cliff_golem"], share: 0.34 },
};
/** One ordinary attack as health times defence (advfoes.js ROLE_HIT; a test keeps the two alike). */
const HIT = 460;
const hp = (hits, def) => Math.round(((hits - 0.45) * HIT) / def);

export const FOES2 = {
  cliff_golem: { name: NAMES2.cliff_golem, family: "local", area: "wells", element: "stone", size: 48, hp: hp(GOLEM.hits, 22), atk: 18, def: 22, spd: 12, speed: 0.46,
    role: "golem", reach: 58, keep: 0, every: 3, letters: 10, moves: ["golem_fist", "golem_throw", "golem_drop"], tick: "golem", hurt: "golem", beaten: "golem", wake: 84, byWall: true,
    band: "close", hits: GOLEM.hits, nameless: true, fresh: true, rig: "golem", traits: {}, left: "stones_settle", ground: null, tier: 1, look: { fill: "#9e4539", hi: "#e6904e" } },
  golem_chip: { name: NAMES2.golem_chip, family: "local", area: "wells", element: "stone", size: 32, hp: hp(1, 14), atk: 13, def: 14, spd: 24, speed: 0.95,
    role: "chase", reach: 44, keep: 0, every: 2, letters: 3, moves: ["chip_hop", "chip_hop"], band: "close", hits: 1, nameless: true, part: true, fresh: true, tick: "chip", rig: "chip", traits: {}, left: null, ground: null, tier: 1, look: { fill: "#9e4539", hi: "#e6904e" } },
};

const row = (id, name, element, power, zone, opts) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, foeOnly: true, ...opts });
export const FOES2_MOVES = [
  row("golem_fist", "Rock Fist", "stone", 30, { kind: "circle", r: 22, at: "front" }, { warn: 0.95, push: 18, text: "It swings one great arm down in front of it. Jump it, or step back." }),
  row("golem_throw", "Thrown Arm", "stone", 34, { kind: "circle", r: 24, at: "target" }, { warn: 1.25, after: "golem_throw", text: "It pulls its own arm off and lobs it at you. Leave the mark; then stand by the arm, and it can't have it back." }),
  row("golem_drop", "Body Drop", "stone", 34, { kind: "circle", r: 42, at: "self" }, { warn: 1, text: "With no arms left it jumps and comes down flat. Jump as it lands, or get clear." }),
  row("chip_hop", "Chip Hop", "stone", 14, { kind: "circle", r: 14, at: "target" }, { warn: 0.6, after: "hop", text: "A broken piece hops at you. Step aside." }),
];

const mem = (f) => f.adv || (f.adv = {});
const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const show = (f) => f.show || (f.show = { rig: "golem", pose: "boulder", gone: [], bits: [] });
const arms = (f) => 2 - show(f).gone.length;

export const FOES2_ROLES = {
  golem: {
    think(ctx) {
      const { f, me, d, api } = ctx, s = mem(f), v = show(f);
      if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
      const left = arms(f), bit = v.bits[0];
      if (left < 2 && bit && api.time >= (s.fetchAt || 0) && near(me, bit) > GOLEM.guardR && d > 40) { // its arm is lying there and nobody is standing by it
        if (near(f, bit) < 14) { // it puts it back on
          v.bits.shift(); v.gone.shift();
          f.nextAt = Math.max(f.nextAt, api.time + 0.8);
          api.event({ kind: "golem-mend", x: f.x, y: f.y });
        } else api.walkTo(bit, 1.15);
        return;
      }
      const near1 = left ? 40 : 30;
      if (d > near1 && !(left && d > GOLEM.throwFrom && d < GOLEM.throwTo && api.canAttack())) api.follow({ x: me.x, y: me.y }, left ? 1 : GOLEM.armless);
      if (!api.canAttack()) return;
      if (!left) { if (d < 52) api.attack("golem_drop"); }
      else if (d <= 58) api.attack("golem_fist");
      else if (d >= GOLEM.throwFrom && d <= GOLEM.throwTo) api.attack("golem_throw");
    },
  },
};
export const FOES2_AFTER = {
  /** The arm leaves its shoulder and lies where it landed. */
  golem_throw: {
    landed(ctx) {
      const { f, z, api } = ctx, v = show(f);
      if (v.gone.length >= 2) return;
      const limb = v.gone.includes(f.face < 0 ? "l" : "r") ? (f.face < 0 ? "r" : "l") : f.face < 0 ? "l" : "r";
      v.gone.push(limb);
      const p = api.canStand(z.x, z.y + 4) ? { x: z.x, y: z.y + 4 } : { x: f.x + (z.x - f.x) * 0.5, y: f.y + (z.y + 4 - f.y) * 0.5 };
      v.bits.push({ x: Math.round(p.x), y: Math.round(p.y) });
      mem(f).fetchAt = api.time + GOLEM.regrow;
    },
  },
};
export const FOES2_TICK = {
  /** Asleep it is stones at the cliff's foot, until the creature comes close or something hits it. */
  golem(ctx) {
    const { f, d, info, api } = ctx, s = mem(f), v = show(f);
    if (s.awakeAt == null) {
      if (d > (info.wake || 84) && !s.hit) { v.pose = "boulder"; return true; }
      s.awakeAt = api.time; f.state = "chase";
      f.nextAt = Math.max(f.nextAt || 0, api.time + 1.5);
      api.event({ kind: "foe-wake", x: f.x, y: f.y });
    }
    const t = (api.time - s.awakeAt) / 0.9;
    if (t < 1) { v.pose = "wake"; v.t = t; return true; }
    v.pose = null;
    return false;
  },
  chip(ctx) { if (!ctx.f.show) ctx.f.show = { rig: "chip", pose: null, gone: [], bits: [] }; return false; },
};
export const FOES2_HURT = {
  /** Its arms are its armour. */
  golem(ctx) { mem(ctx.f).hit = true; if (!ctx.burn) ctx.dmg *= 1 - GOLEM.armour * arms(ctx.f); },
};
export const FOES2_BEATEN = {
  /** It falls back into a heap; once the fog is thick (or it wore a crown) two pieces of the heap get up. */
  golem(ctx) {
    const { f, api } = ctx;
    if ((ctx.fog || 0) < GOLEM.chipsFrom && !f.elite) return;
    for (const c of api.spawn("golem_chip", { x: f.x, y: f.y }, { n: 2 })) c.nextAt = api.time + 1.2;
  },
};

/** The foes an area has of its own, or null (advbattle.js pickFoe). */
export const nativesOf = (area) => NATIVES[area] || null;
/** For a foe that belongs to the cliffs: the nearest spot to `p` with rock right behind it (above it on the screen).
 * `stand(x, y)`: whether it can stand there. Never at the map's top edge, where its body would be cut off. Null when there is no rock near. */
export function wallSpot(p, stand, tile = 16) {
  let best = null, bd = 1e9;
  for (let dy = -8; dy <= 8; dy++) for (let dx = -10; dx <= 10; dx++) {
    const x = (Math.floor(p.x / tile) + dx + 0.5) * tile, y = (Math.floor(p.y / tile) + dy + 0.5) * tile, d = Math.hypot(x - p.x, y - p.y);
    if (d < bd && y > 3 * tile && stand(x, y) && stand(x, y + tile) && !stand(x, y - tile) && !stand(x, y - 2 * tile)) { bd = d; best = { x, y }; }
  }
  return best;
}
