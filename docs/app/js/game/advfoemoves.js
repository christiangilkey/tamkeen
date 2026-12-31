// Adventure mode's foe behaviours (prototype "adventure"; game/ADVENTURE-PLAN.md 6.5-6.6). Owned by the foes team; the
// engine (advbattle.js) looks these up by name. The contract: adventure-engine-hooks.md in the main chat's notes. In
// short, a FOES row (advfoes.js) names what it uses:
//   role: "<name>"     ROLES[name].think(ctx, h) moves it while it chases (built in, no entry needed: chase, kite,
//                      plant, leap)
//   choose: "<name>"   CHOOSE[name](ctx) -> the move to use now (or null for the engine's own pick); without the
//                      field, CHOOSE[<the foe's id>] if there is one
//   beaten: "<name>"   BEATEN[name](ctx): what it leaves behind; without the field, BEATEN[<the foe's id>]
//   a move's after: "<name>"  AFTER[name].landed(ctx) as it lands (built in: hop, roll, fan, heal; puddle: n)
//   tick: "<name>"     TICK[name](ctx, h) every moment, chasing or not (sleep, auras); return true and it does nothing
//                      else this moment. Without the field, TICK[<the foe's id>] (a guardian: its guardian id)
//   hurt: "<name>"     HURT[name](ctx) as it is hit: ctx.dmg may be changed (0 blocks), ctx.from {x, y} is where the
//                      blow came from. Without the field, HURT[<the foe's id>] (a guardian: its guardian id)
//   ELITES[name]       multipliers for an elite ("Fog-crowned") foe: hp, atk, letters; look.tint; and its own tick and
//                      hurt, run after the foe's
// A move (FOE_MOVES) may have: zone kinds row {n, r, step, wave}, orb {r, speed, life}, safe {r}, circle at "sides"
// {r, off}; repeat {n, gap} (aimed again each time); track (a line follows the creature for 3/4 of its warning);
// push (px); then: "burn" or burn {s, dps}; selfHurt (a share of its own health).
// ctx: { a, f (the foe), info (its FOES row), me (the player's creature: read only), d (how far), z and mv (AFTER),
//        plain and sig (CHOOSE: its two moves), friendsNear(r) (CHOOSE), api }
// ctx.api: walkTo(pt, share) follow(pt, share) backOff(share) canAttack() attack(moveId) puddle(x, y, r, s)
//          ring(x, y, r, s, heal) bramble(x0, y0, x1, y1, s) moveTo(x, y, {slide}) dizzy(s) spawn(kind, at, {n, elite})
//          foes() own(kind) clear(kind) (its own "brambles", "rings", "puddles") shielded() blocked(x0, y0, x1, y1)
//          canStand(x, y) rand() time event(e) hide(on) teleport(x, y) cloud(x, y, r, s, {cdSlow}) fire(x, y, r, s, dps)
//          hurtMe(dmg, {element}) heal(n) mark(tag) (drawn: "sleeping", "shield", "banner"...) lastMove (the player's:
//          {id, power, element, at, time}) hazard (the area's, advhazards.js) hz (advhazards.js itself)
// The engine keeps the rules: every attack warns first, nothing lands through the shield, at most 8 foes awake.
// No screen code, and nothing imported from advbattle.js.
// The second set of foes (advfoes2.js) and the new bosses (advboss-moves.js) keep their own moves and behaviours, added
// to these tables at the bottom.
//
// Every move here belongs to a foe, a guardian or the Word Collector, never to a creature: they live in this table,
// never in data.js MOVES, so no creature can learn, buy, be gifted, merge into or arrive holding one (raid.js keeps
// BOSS_MOVES apart the same way; tests/js/advfoes.test.mjs checks both). The plan's rule for every attack (after Risk of
// Rain 2): a warning first, a shape on the ground (the raids' danger zones), then it lands on whoever is still inside,
// and there is always a way out. A move: `power` (as a raid boss move's), `zone`, `warn` (s), `then` (slow, stun,
// burn), `after`, and a line saying how to dodge it (`text`).


import { FOES2_AFTER, FOES2_BEATEN, FOES2_HURT, FOES2_MOVES, FOES2_ROLES, FOES2_TICK } from "./advfoes2.js";
import { MINI_AFTER, MINI_BEATEN, MINI_HURT, MINI_MOVES, MINI_ROLES, MINI_TICK } from "./advminiboss.js";
import { FIRE_AFTER, FIRE_GONE, FIRE_HURT, FIRE_MOVES, FIRE_ROLES, FIRE_TICK } from "./advboss-ifrit.js";
import { GEODE_AFTER, GEODE_HURT, GEODE_MOVES, GEODE_ROLES, GEODE_TICK } from "./advboss-geode.js";
import { HALVES_AFTER, HALVES_HURT, HALVES_MOVES, HALVES_ROLES, HALVES_TICK } from "./advboss-nasnas.js";
import { HEAR_AFTER, HEAR_HURT, HEAR_MOVES, HEAR_ROLES, HEAR_TICK } from "./advboss-mumbler.js";
import { JUNK_HURT, JUNK_MOVES, JUNK_ROLES, JUNK_TICK } from "./advboss-static.js";
import { TALE_AFTER, TALE_HURT, TALE_MOVES, TALE_ROLES, TALE_TICK } from "./advboss-collector.js";
import { STORM_AFTER, STORM_HURT, STORM_MOVES, STORM_ROLES, STORM_TICK } from "./advboss-marid.js";
import { PAGE_AFTER, PAGE_HURT, PAGE_MOVES, PAGE_ROLES, PAGE_TICK } from "./advboss-page.js";
import { TIDE_AFTER, TIDE_HURT, TIDE_MOVES, TIDE_ROLES, TIDE_TICK } from "./advboss-tide.js";
import { SILAT_AFTER, SILAT_HURT, SILAT_MOVES, SILAT_ROLES, SILAT_TICK } from "./advboss-silat.js";
import { BOSS_AFTER, BOSS_FOE_MOVES, BOSS_HURT, BOSS_ROLES, BOSS_TICK } from "./advboss-moves.js";

const fm = (id, name, element, power, zone, opts = {}) => ({ id, name, element, power, zone, warn: 1, then: null, after: null, foeOnly: true, ...opts });

export const FOE_MOVES = [
  // ---- the Collector's makings (every area) ----
  fm("ink_nip", "Ink Nip", "dusk", 18, { kind: "circle", r: 14, at: "front" }, { warn: 0.6, text: "A quick bite in front of it." }),
  fm("blot_hop", "Blot Hop", "dusk", 26, { kind: "circle", r: 18, at: "target" }, { warn: 0.6, after: "hop", puddle: 2, text: "It crouches, hops onto you and leaves an ink puddle that slows. Step aside." }),
  fm("paper_cuts", "Paper Cuts", "dusk", 20, { kind: "line", w: 8, len: 170 }, { warn: 1.2, after: "fan", text: "Its edges glow while it aims, then three paper darts fly in a narrow fan. Trees and walls block them." }),
  fm("jar_bump", "Jar Bump", "dusk", 22, { kind: "circle", r: 18, at: "front" }, { warn: 0.8, text: "It shoulders forward with its heavy glass." }),
  fm("jar_light", "Jar-light", "dusk", 46, { kind: "line", w: 14, len: 240 }, { warn: 2, track: true, then: "burn", text: "The lid rattles and a red line tracks you, then the trapped light bursts along it. Break the line with a wall." }),
  fm("dust_flick", "Dust Flick", "dusk", 14, { kind: "circle", r: 14, at: "target" }, { warn: 0.8, text: "A pinch of grey dust flicked at you." }),
  fm("hush_dust", "Hush Dust", "dusk", 12, { kind: "circle", r: 40, at: "target" }, { warn: 2, after: "cloud", cloud: 6, text: "A dust ball shows over its head, then it's thrown. In the cloud your moves come back at half speed. Leave the cloud." }),
  fm("seal_bump", "Seal Bump", "ember", 18, { kind: "circle", r: 16, at: "front" }, { warn: 0.7, text: "It bumps you with its stamp face." }),
  fm("stamp", "Stamp", "ember", 34, { kind: "circle", r: 22, at: "target" }, { warn: 1, then: "stun", text: "A red ring under you, then a stamp. Leave the ring." }),
  fm("drip_splat", "Drip Splat", "ember", 12, { kind: "circle", r: 12, at: "target" }, { warn: 0.6, text: "A drip of hot wax lands where you stand." }),
  fm("nib_jab", "Nib Jab", "dusk", 26, { kind: "circle", r: 18, at: "front" }, { warn: 0.7, text: "A stab of its nib in front of it." }),
  fm("inkline", "Inkline", "dusk", 40, { kind: "row", n: 7, r: 15, step: 0.09 }, { warn: 1, text: "It plunges its nib, and a line of ink spikes races toward you along the ground. Step sideways." }),

  // ---- Lantern bay shore: the lighthouse that forgot its light ----
  fm("claw_pinch", "Claw Pinch", "tide", 20, { kind: "circle", r: 15, at: "front" }, { warn: 0.6, text: "A snap of its claw." }),
  fm("barnacle_lob", "Barnacle Lob", "tide", 28, { kind: "circles", n: 3, r: 18 }, { warn: 1.5, after: "burrow", text: "It buries in the sand and lobs barnacle balls; their landing rings show first. Keep moving, or rush it." }),
  fm("jelly_sting", "Jelly Sting", "tide", 16, { kind: "circle", r: 14, at: "front" }, { warn: 0.6, then: "slow", text: "A trailing sting." }),
  fm("tide_pulse", "Tide Pulse", "tide", 36, { kind: "circle", r: 46, at: "self" }, { warn: 1, push: 30, text: "It glows brighter, then pulses a ring of water. Step out of the ring, or beat it first." }),
  fm("gull_peck", "Gull Peck", "spark", 16, { kind: "circle", r: 14, at: "front" }, { warn: 0.5, text: "A sharp peck." }),
  fm("gull_dive", "Gull Dive", "spark", 30, { kind: "line", w: 18, len: 210 }, { warn: 1.1, after: "dash", text: "Its shadow marks a line on the ground, then it dives along it. Step off the line." }),

  // ---- Willow falls: the garden nobody tends ----
  fm("bramble_jab", "Bramble Jab", "grove", 20, { kind: "circle", r: 15, at: "front" }, { warn: 0.6, text: "A jab of thorns in front of it." }),
  fm("thorn_roll", "Thorn Roll", "grove", 34, { kind: "line", w: 22, len: 190 }, { warn: 1.2, after: "roll", text: "It scrapes and lowers its head, then rolls as a thorn ball in a straight line. Sidestep: it is dizzy if it hits a tree." }),
  fm("spore_puff", "Spore Puff", "grove", 18, { kind: "circle", r: 22, at: "target" }, { warn: 1, then: "slow", text: "A puff of spores lands where you stand." }),
  fm("moss_ring", "Moss Ring", "grove", 0, { kind: "circle", r: 46, at: "self" }, { warn: 1.4, after: "heal", heal: 8, text: "It plants itself and grows a ring of moss that heals the foes in it. Beat it first." }),
  fm("tongue_flick", "Tongue Flick", "tide", 16, { kind: "line", w: 10, len: 70 }, { warn: 0.6, text: "Its tongue flicks out in a short line." }),
  fm("lily_leap", "Lily Leap", "tide", 30, { kind: "circle", r: 24, at: "target" }, { warn: 0.8, after: "hop", text: "It croaks, a splash mark shows where it will land, then it leaps. Leave the mark." }),

  // ---- Ember springs: the fires that lost their rhythm ----
  fm("tail_whip", "Tail Whip", "ember", 18, { kind: "circle", r: 16, at: "front" }, { warn: 0.6, text: "A flick of its hot tail." }),
  fm("cinder_spit", "Cinder Spit", "ember", 30, { kind: "orb", r: 12, speed: 70, life: 2.6 }, { warn: 0.6, then: "burn", text: "Its throat glows, then a slow fireball comes at you. Strafe." }),
  fm("tick_nip", "Tick Nip", "ember", 14, { kind: "circle", r: 12, at: "front" }, { warn: 0.5, text: "A hot little bite." }),
  fm("tick_pop", "Tick Pop", "ember", 32, { kind: "circle", r: 26, at: "target" }, { warn: 0.8, after: "pop", fire: 4, selfHurt: 0.5, text: "It swells and flashes, leaps and pops into a small fire patch. Dodge the landing." }),
  fm("lava_lob", "Lava Lob", "ember", 22, { kind: "circle", r: 18, at: "target" }, { warn: 1.2, after: "fire", fire: 3, text: "A blob of lava arcs over and burns the ground where it lands." }),
  fm("vent_burst", "Vent Burst", "ember", 38, { kind: "circle", r: 28, at: "target" }, { warn: 1, after: "hop", push: 24, text: "The ground shimmers in a ring under you, then it bursts up from below. Keep moving." }),

  // ---- Stormwatch tarn: the watch with no one to call it ----
  fm("static_zap", "Static Zap", "spark", 14, { kind: "circle", r: 14, at: "front" }, { warn: 0.5, then: "stun", text: "A crackle of static." }),
  fm("spark_ball", "Spark Ball", "spark", 30, { kind: "orb", r: 14, speed: 55, life: 3.5 }, { warn: 1, text: "Sparks over its head, then a slow ball follows you; it can't be shot down. Outrun it." }),
  fm("headbutt", "Headbutt", "spark", 22, { kind: "circle", r: 18, at: "front" }, { warn: 0.7, push: 20, text: "It lowers its horns and butts." }),
  fm("thunder_ring", "Thunder Ring", "spark", 34, { kind: "ring", r0: 20, r1: 170, gap: 34 }, { warn: 1, text: "It rears up, then a ring of lightning rolls outward. Jump over it, or stay far away." }),
  fm("rook_peck", "Rook Peck", "spark", 14, { kind: "circle", r: 14, at: "front" }, { warn: 0.5, text: "A peck from above." }),
  fm("bell_strike", "Bell Strike", "spark", 26, { kind: "circle", r: 22, at: "target" }, { warn: 0.9, repeat: { n: 3, gap: 0.55 }, text: "It clangs; three lightning marks drop one by one on where you are. Keep moving." }),

  // ---- Crystal grotto: the dark under the hill ----
  fm("mandible", "Mandible", "stone", 20, { kind: "circle", r: 16, at: "front" }, { warn: 0.6, text: "A snap of crystal jaws." }),
  fm("geode_roll", "Geode Roll", "stone", 36, { kind: "line", w: 22, len: 180 }, { warn: 1.4, after: "dash", curl: true, text: "It curls up (hits from the front bounce off), then uncurls into a roll. Hit it from the side or as it uncurls." }),
  fm("bat_bite", "Bat Bite", "dusk", 14, { kind: "circle", r: 13, at: "front" }, { warn: 0.4, text: "A darting bite." }),
  fm("shriek", "Shriek", "dusk", 18, { kind: "cone", deg: 70, r: 100 }, { warn: 0.4, push: 44, text: "A quick shriek in a cone pushes you back. Read its glow." }),
  fm("crystal_spike", "Crystal Spike", "stone", 22, { kind: "circle", r: 26, at: "self" }, { warn: 0.8, text: "Spikes grow out round it." }),
  fm("crystal_shard", "Crystal Shard", "stone", 30, { kind: "orb", r: 10, speed: 85, life: 2.4 }, { warn: 1, text: "It shrinks, then fires a crystal shard that follows you. Hide behind rock." }),

  // ---- Mistmere: the marsh where the wisps lost their places ----
  fm("wisp_touch", "Wisp Touch", "dusk", 14, { kind: "circle", r: 14, at: "front" }, { warn: 0.5, text: "A cold touch." }),
  fm("double_slash", "Double Slash", "dusk", 22, { kind: "circle", r: 20, at: "target" }, { warn: 0.6, after: "blink", repeat: { n: 2, gap: 0.35 }, text: "It blinks toward you in a zig-zag, leaving afterimages, then slashes twice. Listen for the chime, then move." }),
  fm("maw_chomp", "Maw Chomp", "tide", 30, { kind: "circle", r: 26, at: "front" }, { warn: 0.8, text: "Its great jaws snap shut in front of it." }),
  fm("maw_spit", "Maw Spit", "tide", 36, { kind: "line", w: 18, len: 230 }, { warn: 1, then: "slow", text: "It rises, charges, and spits a jet of black water. Go round, or wake it on purpose." }),
  fm("wing_buffet", "Wing Buffet", "dusk", 18, { kind: "cone", deg: 60, r: 60 }, { warn: 0.7, push: 20, text: "A heavy beat of its wings." }),
  fm("twin_orbs", "Twin Orbs", "dusk", 34, { kind: "circle", r: 40, at: "sides" }, { warn: 2, fog: true, text: "It charges an orb in each wing, and each bursts in a wide circle. Get out of both." }),

  // ---- the Sunken dungeon: why the crypt is flooded ----
  fm("helm_bash", "Helm Bash", "stone", 22, { kind: "circle", r: 18, at: "front" }, { warn: 0.7, text: "A blow of an empty gauntlet." }),
  fm("chain_sweep", "Chain Sweep", "stone", 34, { kind: "ring", r0: 8, r1: 86, gap: 44 }, { warn: 1, text: "It winds up, then sweeps its chain round. One side stays open: stand there, or jump it." }),
  fm("rat_nip", "Rat Nip", "dusk", 10, { kind: "circle", r: 12, at: "front" }, { warn: 0.4, text: "A quick nip." }),
  fm("rat_lunge", "Rat Lunge", "dusk", 16, { kind: "line", w: 12, len: 70 }, { warn: 0.35, after: "dash", text: "A short, quick lunge. Keep them in front of you." }),
  fm("stone_claw", "Stone Claw", "stone", 22, { kind: "circle", r: 18, at: "front" }, { warn: 0.7, text: "A swipe of stone claws." }),
  fm("gargoyle_slam", "Gargoyle Slam", "stone", 40, { kind: "circle", r: 30, at: "target" }, { warn: 1, after: "hop", then: "stun", text: "Still as a statue, then it leaps toward you and slams; its shadow grows first. Leave the shadow." }),

  // ---- the Old fort: the Collector's stronghold ----
  fm("magpie_peck", "Magpie Peck", "spark", 14, { kind: "circle", r: 14, at: "front" }, { warn: 0.5, text: "A peck at anything that glints." }),
  fm("plant_banner", "Plant Banner", "dusk", 0, { kind: "circle", r: 70, at: "self" }, { warn: 1, after: "banner", text: "It plants a Collector's banner; foes in its ring take less. Knock the banner down first." }),
  fm("straw_swat", "Straw Swat", "grove", 16, { kind: "circle", r: 16, at: "front" }, { warn: 0.6, text: "A swat of a straw arm." }),
  fm("bolt", "Bolt", "stone", 34, { kind: "line", w: 10, len: 280 }, { warn: 1, text: "A red line from its bow, then a bolt along it. Step off the line." }),
  fm("tortoise_bite", "Tortoise Bite", "stone", 18, { kind: "circle", r: 15, at: "front" }, { warn: 0.7, text: "A slow, hard bite." }),
  fm("shield_bash", "Shield Bash", "stone", 28, { kind: "cone", deg: 70, r: 64 }, { warn: 0.8, push: 48, text: "Its shield blocks from the front, and a bash pushes you back. Circle round it." }),

  // ---- the Echo mines: the mines that echo the wrong thing ----
  fm("wing_clip", "Wing Clip", "dusk", 14, { kind: "circle", r: 14, at: "front" }, { warn: 0.5, text: "A clip of a leathery wing." }),
  fm("echo", "Echo", "dusk", 22, { kind: "circle", r: 30, at: "target" }, { warn: 1, echo: true, text: "It repeats your last move back at you a second later, shown first as a faint copy. Don't stand where you just attacked." }),
  fm("grub_bump", "Grub Bump", "stone", 18, { kind: "circle", r: 18, at: "front" }, { warn: 0.8, text: "A slow, heavy shove." }),
  fm("rock_bombs", "Rock Bombs", "stone", 28, { kind: "row", n: 4, r: 18, step: 0 }, { warn: 1, text: "It lays a line of rock bombs that pop a second later. Step off the line." }),
  fm("roof_fall", "Roof Fall", "stone", 30, { kind: "circle", r: 70, at: "self" }, { warn: 2, text: "Badly hurt, it rumbles and the roof falls in a wide circle round it. Run." }),
  fm("shovel_swipe", "Shovel Swipe", "stone", 18, { kind: "circle", r: 16, at: "front" }, { warn: 0.6, text: "A swipe of broad digging claws." }),
  fm("ore_drop", "Ore Drop", "stone", 34, { kind: "circle", r: 28, at: "target" }, { warn: 1.5, text: "It slams the ground; a red circle marks a falling rock. Leave the circle." }),

  // ---- the Archive: the Collector's own house ----
  fm("mite_nibble", "Mite Nibble", "dusk", 8, { kind: "circle", r: 11, at: "front" }, { warn: 0.3, text: "A tiny nip, then it runs." }),
  fm("shelf_slam", "Shelf Slam", "stone", 30, { kind: "circle", r: 28, at: "front" }, { warn: 1, text: "It tips forward and slams down." }),
  fm("ink_wave", "Ink Wave", "dusk", 34, { kind: "row", n: 9, r: 15, step: 0.12, wave: 34 }, { warn: 3, text: "It charges, then fires a wavy line of ink balls. Read the wave and step through." }),

  // ---- the Spark-crowned elites: the spark that jumps after each attack ----
  fm("spark_chain", "Spark Chain", "spark", 14, { kind: "circle", r: 18, at: "target" }, { warn: 0.5, text: "A spark jumps from its crown to where you stand." }),

  // ---- the guardians that have no raid moves of their own ----
  // The Tide leviathan (Lantern bay shore), walking form: the keeper of the dark lighthouse's rock
  fm("tidal_slam", "Tidal Slam", "tide", 48, { kind: "circle", r: 44, at: "target" }, { warn: 1.2, push: 40, text: "It rears and brings its weight down where you stand. Get out from under it." }),
  fm("undertow", "Undertow", "tide", 40, { kind: "line", w: 34, len: 280 }, { warn: 1.2, then: "slow", text: "A surge of sea water rushes along a wide line. Leave the line." }),
  fm("spray_volley", "Spray Volley", "tide", 30, { kind: "circles", n: 5, r: 20 }, { warn: 1.2, text: "It blows spray high; it rains down in circles round you. Move off the circles." }),
  fm("whirlpool", "Whirlpool", "tide", 60, { kind: "ring", r0: 40, r1: 220, gap: 40 }, { warn: 1.6, then: "slow", text: "The sand turns to sea and a ring of water rolls out. Jump over it." }),
  // The Geode warden (Crystal grotto): a beetle grown so old its geode became a hill
  fm("crystal_rain", "Crystal Rain", "stone", 34, { kind: "circles", n: 6, r: 20 }, { warn: 1.3, text: "Crystals fall from the roof all round. Find a gap." }),
  fm("geode_slam", "Geode Slam", "stone", 52, { kind: "circle", r: 42, at: "target" }, { warn: 1.3, then: "stun", text: "It rolls up and crashes down on your spot. Get out from under the circle." }),
  fm("shard_spray", "Shard Spray", "stone", 40, { kind: "cone", deg: 50, r: 180 }, { warn: 1, text: "A spray of shards in front of it. Step out of the cone." }),
  fm("crystal_ring", "Crystal Ring", "stone", 64, { kind: "ring", r0: 50, r1: 210, gap: 0 }, { warn: 1.6, dark: true, text: "The crystals go dark and a ring of spikes rolls out. Stay close to the warden, inside the ring." }),
  // The Mumbler (Sunken dungeon): the crypt's echo of every word said in it, mumbled wrong
  fm("mumble_wave", "Mumble Wave", "dusk", 38, { kind: "ring", r0: 24, r1: 160, gap: 30 }, { warn: 1.1, text: "A ring of mumbled words rolls out. Jump over it, or stay far away." }),
  fm("dripping_words", "Dripping Words", "tide", 30, { kind: "circles", n: 5, r: 22 }, { warn: 1.2, then: "slow", text: "Words drip from the crypt's roof in circles round you. Move off them." }),
  fm("chain_of_words", "Chain of Words", "dusk", 42, { kind: "cone", deg: 120, r: 150 }, { warn: 1.2, text: "A chain of words swings round in front of it. Get behind it." }),
  fm("drown_out", "Drown Out", "tide", 66, { kind: "safe", r: 44 }, { warn: 2.4, text: "Water fills the crypt except one dry spot. Get into the dry spot." }),
  // Static (the Old fort): the noise between stations, the fort's last alarm
  fm("static_burst", "Static Burst", "spark", 36, { kind: "circles", n: 7, r: 18 }, { warn: 1.1, text: "Bursts of static all over the yard. Find a gap." }),
  fm("feedback_line", "Feedback Line", "spark", 44, { kind: "line", w: 26, len: 300 }, { warn: 1.1, then: "stun", text: "A screech of feedback along a line. Leave the line." }),
  fm("alarm_cone", "Alarm Cone", "spark", 40, { kind: "cone", deg: 45, r: 170 }, { warn: 1, push: 30, text: "A blare of alarm in front of it. Step out of the cone." }),
  fm("white_noise", "White Noise", "spark", 70, { kind: "ring", r0: 60, r1: 220, gap: 0 }, { warn: 1.6, dark: true, text: "The torches gutter and a ring of noise rolls out. Stay close, inside the ring." }),
  // Blank Page (the Echo mines): a page the Collector wiped clean, which wipes what it touches
  fm("erase", "Erase", "dusk", 46, { kind: "circle", r: 40, at: "target" }, { warn: 1.2, then: "slow", text: "A blank patch spreads where you stand. Get out of it." }),
  fm("margin_lines", "Margin Lines", "dusk", 24, { kind: "row", n: 8, r: 16, step: 0.08 }, { warn: 1, text: "Ruled lines race along the ground toward you. Step sideways." }),
  fm("page_fold", "Page Fold", "dusk", 40, { kind: "cone", deg: 60, r: 160 }, { warn: 1.1, text: "It folds over the ground in front of it. Step out of the cone." }),
  fm("blank_out", "Blank Out", "dusk", 68, { kind: "safe", r: 44 }, { warn: 2.4, text: "Everything goes white but one spot. Get into the spot." }),

  // ---- the Word Collector (the Archive; the final boss, decision 8) ----
  fm("jar_toss", "Jar Toss", "dusk", 40, { kind: "circles", n: 5, r: 22 }, { warn: 1.2, text: "He tosses jars that shatter in circles round you. Move off the circles." }),
  fm("quill_storm", "Quill Storm", "dusk", 44, { kind: "row", n: 10, r: 16, step: 0.07, wave: 40 }, { warn: 1.2, text: "A storm of quills races along the floor. Read the wave and step through." }),
  fm("ink_tide", "Ink Tide", "tide", 40, { kind: "cone", deg: 150, r: 200 }, { warn: 1.3, then: "slow", text: "A wave of ink washes out in front of him. Get behind him." }),
  fm("call_makings", "Call the Makings", "dusk", 0, { kind: "circle", r: 60, at: "self" }, { warn: 1.2, after: "summon", summon: ["inkling", "page_wisp", "wax_seal"], n: 2, text: "He scatters letters, and two of his makings stand up out of them." }),
  fm("set_jars", "Set the Jars", "dusk", 0, { kind: "circle", r: 90, at: "self" }, { warn: 1.2, after: "jars", jars: 4, text: "He sets out his jars; while one stands he hardly feels a thing. Break the jars." }),
  fm("the_collection", "The Collection", "dusk", 80, { kind: "safe", r: 46 }, { warn: 2.6, text: "Every jar opens at once and the fog fills the hall but one clear spot. Get into the clear spot." }),

  ...FOES2_MOVES, ...BOSS_FOE_MOVES, ...MINI_MOVES, ...SILAT_MOVES, ...TIDE_MOVES, ...PAGE_MOVES, ...FIRE_MOVES, ...STORM_MOVES, ...GEODE_MOVES, ...HALVES_MOVES, ...HEAR_MOVES, ...JUNK_MOVES, ...TALE_MOVES, // (prototypes adv_foes_new, adv_bosses_new, adv_minibosses, adv_boss_ideas)
];


const BY_ID = new Map(FOE_MOVES.map((m) => [m.id, m]));
export const foeMove = (id) => BY_ID.get(id) || FOE_MOVES.find((x) => x.id === id) || null; // (a test may add one)
export const isFoeMove = (id) => !!foeMove(id);
export const FOE_MOVE_IDS = FOE_MOVES.map((m) => m.id);
/** The zone shapes a foe move may use (advbattle.js attack() draws each). */
// ---------- how high an attack comes (prototype adv_jump; the owner, 2026-12-23: "a jump should dodge an attack if the
// attack is on the same level; if the attack is higher and on the same level as the creature then it doesn't dodge") ----------
// Every attack is LOW or HIGH. A LOW attack runs along the ground the creature jumped from (a bite or swipe in front, a
// roll, a line or a row racing along the ground, a ring rolling out, a sweep, a cone washing over the floor): a creature
// in the air is over it. A HIGH attack is up where the jumping creature is (something that falls, is lobbed or thrown
// onto its spot, a ball that floats after it, a flier's peck or dive, a blast of sound or wind, a hall filling up): a
// jump does not dodge it. The rule goes by the shape, so it can be read on the screen; the few that differ from their
// shape are named here.
const HIGH_BY_NAME = new Set(["gull_peck", "gull_dive", "rook_peck", "bat_bite", "wing_clip", "shriek", "wing_buffet", "roof_fall", "shard_spray", "alarm_cone", "smoke_breath"]);
const LOW_BY_NAME = new Set(["double_slash"]);
const LOW_SHAPES = new Set(["line", "row", "ring", "sweep", "cone", "cross", "bands", "spiral"]);
/** Whether a move's attack comes in high (`zone`: its shape, the move's own unless a shorter one is given). */
export function attackHigh(mv, zone = mv && mv.zone) {
  if (!mv || !zone) return true;
  if (HIGH_BY_NAME.has(mv.id)) return true;
  if (LOW_BY_NAME.has(mv.id)) return false;
  if (LOW_SHAPES.has(zone.kind)) return false;
  if (zone.kind === "circle") return !(zone.at === "front" || zone.at === "self"); // (in front of it or round it: on the ground; on the creature's spot: from above)
  return true; // (circles, an orb, the one safe spot, and any shape not named: not dodged by a jump)
}

// ---------- which attacks cross from one level of ground to another (prototype adv_high_ground) ----------
// On a hill or under it, a LOW attack stays on the level it was made on: a bite, a roll, spikes racing along the
// ground, a ring rolling out can't climb a cliff or fall off one. The low attacks that FLY do cross: a dart, a bolt, a
// beam of light, a jet of water, a ball of ink. A HIGH attack reaches every level (it comes from above anyway).
const FLIES = new Set(["paper_cuts", "jar_light", "bolt", "maw_spit", "ink_wave", "tongue_flick", "feedback_line"]);
/** Whether a move's attack reaches a creature on another level of ground. */
export const attackCrosses = (mv, zone = mv && mv.zone) => !mv || attackHigh(mv, zone) || FLIES.has(mv.id);

export const FOE_ZONE_KINDS = ["circle", "circles", "line", "cone", "ring", "row", "orb", "safe"];

// ---------- small helpers (no screen code; a foe's own scratch state lives on it, as f.adv) ----------
const HIT_UP = 4; // (advbattle.js: zones sit this far above a creature's feet)
const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const mem = (f) => f.adv || (f.adv = {});
/** A spot near `p` the foe can stand on (or float over), or null. */
function spotNear(ctx, p, rMin, rMax) {
  const { api } = ctx;
  for (let k = 0; k < 10; k++) {
    const ang = api.rand() * Math.PI * 2, r = rMin + api.rand() * (rMax - rMin);
    const x = p.x + Math.cos(ang) * r, y = p.y + Math.sin(ang) * r;
    if (api.canStand(x, y)) return { x, y }; // (a flier too stops only where a walker could stand: never over a wall, out of reach)
  }
  return null;
}
/** The foe's next move as advbattle.js chooseMove picks it: its CHOOSE entry, else its signature where it fits. */
function pickMove(ctx) {
  const { info, f, api } = ctx, [plain, sig] = info.moves;
  const pick = CHOOSE[info.choose || f.kind];
  if (pick) {
    const id = pick({ ...ctx, plain, sig, friendsNear: (r) => api.foes().some((o) => o !== f && near(o, f) < r) });
    if (id) return id;
  }
  const sm = foeMove(sig);
  if (sm && sm.zone.at === "front") return sig;
  if (ctx.d < 56 && foeMove(plain) && foeMove(plain).zone.at === "front") return api.rand() < 0.6 ? plain : sig;
  return sig;
}
/** Chase, or keep off to its range, and attack in reach: what the engine does for a foe with no role. */
function closeIn(ctx, h, share = 1) {
  const { f, info, me, d, api } = ctx;
  const reach = info.reach || 60, keep = info.keep || 0;
  if (keep && d < keep * 0.8) api.backOff(0.7 * share);
  else if (d > reach * 0.85) api.follow({ x: me.x, y: me.y }, share);
  if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
  if (d <= reach && api.canAttack()) api.attack(pickMove(ctx));
}
/** A blow from the front of a foe facing `ang` (radians), within `deg` either side. */
const fromFront = (f, from, ang, deg) => {
  if (!from) return false;
  const a = Math.atan2(from.y - f.y, from.x - f.x);
  const diff = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  return diff < (deg * Math.PI) / 180;
};

// ---------- ROLES: how it moves and when it attacks while it chases ----------
export const ROLES = {
  /** Never walks: rooted on a wall or the ground (Crystal lurker, Crossbow scarecrow, the Bog maw). */
  turret: {
    think(ctx) {
      const { f, me, d, info, api } = ctx;
      if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
      if (d <= (info.reach || 60) && api.canAttack()) api.attack(pickMove(ctx));
    },
  },
  /** Blinks to a new spot near the creature every few seconds (Static sprite). */
  blink: {
    think(ctx, h) {
      const { f, me, info, api } = ctx;
      const s = mem(f);
      if (!f.act && api.time >= (s.blinkAt || 0)) {
        s.blinkAt = api.time + (info.blinkEvery || 3) + api.rand() * 1.2;
        const p = spotNear(ctx, me, 60, info.blinkR || 110);
        if (p) { api.teleport(p.x, p.y); api.event({ kind: "foe-blink", x: p.x, y: p.y }); }
      }
      closeIn(ctx, h);
    },
  },
  /** Flits in short jagged hops, never straight at the creature (Glow bat). */
  flit: {
    think(ctx) {
      const { f, me, d, info, api } = ctx;
      const s = mem(f);
      if (!s.to || api.time >= s.until || near(f, s.to) < 6) { s.until = api.time + 0.5 + api.rand() * 0.4; s.to = spotNear(ctx, me, 30, 90) || { x: me.x, y: me.y }; }
      api.walkTo(s.to, 1.3);
      if (Math.abs(me.x - f.x) > 2) f.face = me.x < f.x ? -1 : 1;
      if (d <= (info.reach || 60) && api.canAttack()) api.attack(pickMove(ctx));
    },
  },
  /** Runs in, bites, runs off for a moment (Index mites). The first of a pack calls the rest in (Grate rats too). */
  pack: {
    think(ctx, h) {
      const { f, info, api } = ctx;
      const s = mem(f);
      if (!s.packed) {
        s.packed = true;
        if (!f.packOf && info.pack) {
          const [lo, hi] = info.pack;
          for (const o of api.spawn(f.kind, { x: f.x, y: f.y }, { n: lo + Math.floor(api.rand() * (hi - lo + 1)) - 1 })) { o.packOf = f.id; mem(o).packed = true; }
        }
      }
      if (!info.hitrun) return closeIn(ctx, h);
      if (api.time < (s.runUntil || 0)) { api.backOff(1.2); return; }
      const before = f.nextAt;
      closeIn(ctx, h, 1.2);
      if (f.nextAt !== before) s.runUntil = api.time + info.hitrun + 0.4; // (it just bit)
    },
  },
  /** A planted banner: it stands (TICK.banner toughens the foes in its ring). */
  banner: { think(ctx) { ctx.api.mark("banner"); } },
  /** Stands and does nothing: the Word Collector's jars, there to be broken. */
  still: { think() {} },
};

// ---------- AFTER: what follows a move as it lands ----------
export const AFTER = {
  /** It dashes to the far end of its line (Fog gull's dive, Geode roll, Rat lunge); a wall stops it, dizzy. */
  dash: {
    landed(ctx) {
      const { z, f, api } = ctx;
      if (!z || z.kind !== "line") return;
      const x = z.x + z.dx * z.len, y = z.y + z.dy * z.len + HIT_UP;
      if (f.fly || api.canStand(x, y)) api.moveTo(x, y);
      if (z.blocked && !f.fly) api.dizzy(1.2);
    },
  },
  /** A cloud stays: inside it the creature's moves come back at half speed (Hush dust). */
  cloud: { landed({ z, mv, api }) { api.cloud(z.x, z.y, z.r || 40, mv.cloud || 5, { cdSlow: 0.5 }); } },
  /** The ground burns where it landed (Lava lob). */
  fire: { landed({ z, mv, api }) { api.fire(z.x, z.y, (z.r || 18) + 2, mv.fire || 3, 4); } },
  /** It leaps onto the spot and pops into a small fire (Ember tick; the move's selfHurt is its cost). */
  pop: {
    landed({ z, mv, f, api }) {
      if (f.fly || api.canStand(z.x, z.y + HIT_UP)) api.moveTo(z.x, z.y + HIT_UP);
      api.fire(z.x, z.y, z.r || 24, mv.fire || 3, 4);
    },
  },
  /** It blinks to where it struck, leaving an afterimage (Lure wisp). */
  blink: { landed({ z, f, api }) { if (f.fly || api.canStand(z.x, z.y + HIT_UP)) { api.event({ kind: "foe-blink", x: f.x, y: f.y }); api.teleport(z.x, z.y + HIT_UP); } } },
  /** It digs into the sand and comes up elsewhere 1.6 s later (Lampshell; TICK.burrower brings it up). */
  burrow: { landed({ f, info, api }) { api.hide(true); api.mark("burrowed"); mem(f).upAt = api.time + (info.burrow || 1.6); } },
  /** It plants a banner beside it, one at a time (Banner bearer). */
  banner: {
    landed({ f, api }) {
      if (api.foes().some((b) => b.kind === "banner" && b.plantedBy === f.id)) return;
      for (const b of api.spawn("banner", { x: f.x, y: f.y })) b.plantedBy = f.id;
    },
  },
  /** Makings stand up out of scattered letters round him (the Word Collector; at most COLLECTOR.makings of his). */
  summon: {
    landed({ f, mv, api }) {
      const kinds = mv.summon || ["inkling"];
      for (let i = 0; i < (mv.n || 2); i++) {
        if (api.foes().filter((o) => o.calledBy === f.id).length >= (mv.cap || 6)) break;
        for (const o of api.spawn(kinds[Math.floor(api.rand() * kinds.length)], { x: f.x, y: f.y })) o.calledBy = f.id;
      }
    },
  },
  /** He sets out his jars round him, up to `jars` standing (the Word Collector; HURT.collector). */
  jars: {
    landed({ f, mv, api }) {
      const n = Math.max(0, (mv.jars || 4) - api.foes().filter((o) => o.kind === "collector_jar").length);
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + api.rand() * 0.4;
        for (const j of api.spawn("collector_jar", { x: f.x + Math.cos(ang) * 90, y: f.y + Math.sin(ang) * 90 })) j.jarOf = f.id;
      }
    },
  },
};

// ---------- CHOOSE: which move now (by the row's `choose`, else the foe's id; a guardian's by its row) ----------
export const CHOOSE = {
  /** The Puffcap grows its ring where friends are near (or now and then), else puffs spores at you. */
  puffcap(ctx) { return ctx.friendsNear(90) || ctx.api.rand() < 0.3 ? ctx.sig : ctx.plain; },
  /** The Lily leaper flicks its tongue when you are close, and leaps when you are not. */
  lily_leaper(ctx) { return ctx.d < 70 ? ctx.plain : ctx.sig; },
  /** Up close it shoulders you; further off its jar-light tracks you. */
  jar_keeper(ctx) { return ctx.d < 60 ? ctx.plain : ctx.sig; },
  /** It plants a banner when none of its own stands and foes are about; else it pecks. */
  banner_bearer(ctx) {
    const mine = ctx.api.foes().some((o) => o.kind === "banner" && o.plantedBy === ctx.f.id);
    return !mine && ctx.friendsNear(160) ? ctx.sig : ctx.d < 60 ? ctx.plain : null;
  },
  /** Badly hurt, it calls the roof down (once); before that, bump or bombs. */
  cave_grub(ctx) {
    const s = mem(ctx.f);
    if (!s.roof && ctx.f.hp < ctx.f.max * 0.35) { s.roof = true; return "roof_fall"; }
    return ctx.d < 56 ? ctx.plain : ctx.sig;
  },
  /** It echoes you only when you've just used a move (within 3 s), else it clips. */
  echo_bat(ctx) { const lm = ctx.api.lastMove; return lm && ctx.api.time - lm.time < 3 ? ctx.sig : ctx.plain; },
  /** Every guardian: the moves of the phase it is in (its row's `phases`, by health share); entering a phase it makes
   * the phase's `open` move first and says its `say` line. Never the same one twice running. */
  guardian(ctx) {
    const { f, info, api } = ctx;
    const phases = info.phases || [];
    const share = f.hp / Math.max(1, f.max);
    let k = 0;
    for (let i = 0; i < phases.length; i++) if (share <= phases[i].at) k = i;
    const p = phases[k];
    if (!p) return null;
    const s = mem(f);
    if (s.phase !== k) {
      s.phase = k;
      f.stage = k; // (on the foe itself, for the drawing: the Word Collector's look changes with his act, adv_collector_look)
      if (p.say) api.event({ kind: "say", text: p.say, x: f.x, y: f.y });
      if (p.open) return (s.last = p.open);
    }
    const list = p.moves.filter((id) => id !== s.last); // (never the same attack twice running, as the raids' bosses: raid.js nextBossMove)
    return (s.last = list[Math.floor(api.rand() * list.length)] || p.moves[0]);
  },
};

// ---------- BEATEN: what it leaves (by the row's `beaten`, else the foe's id) ----------
const hz = (ctx) => ctx.api.hazard || null;
export const BEATEN = {
  /** Its brambles wither, opening the path. */
  thornhog(ctx) { ctx.api.clear("brambles"); },
  /** Its moss ring stays, and now heals you. */
  puffcap(ctx) { for (const r of ctx.api.own("rings")) { r.mine = true; r.until = Infinity; } },
  /** It splits into two smaller ones (Wax seal → two small seals → two drips each). */
  split(ctx) { if (ctx.info.splitInto) ctx.api.spawn(ctx.info.splitInto, { x: ctx.f.x, y: ctx.f.y }, { n: 2 }); },
  /** A banner knocked down: the foes it guarded are as tough as before. */
  banner(ctx) { for (const o of ctx.api.foes()) if (o.bannered === ctx.f.id) { o.bannered = null; if (o.baseDef != null) o.def = o.baseDef; } },
  /** A jar broken: its trapped light goes free (the screen's event; the Collector counts the jars still standing). */
  jar(ctx) { ctx.api.event({ kind: "jar-broken", x: ctx.f.x, y: ctx.f.y }); },
  // What a local's leaving changes in its area (the plan, 6.6 "When beaten"; advhazards.js, each safe with no hazard).
  vent_toad(ctx) { const { hz: H } = ctx.api, h = hz(ctx); H.quietVent(h, H.nearestVent(h, ctx.f.x, ctx.f.y)); },
  grate_rats(ctx) { const { hz: H } = ctx.api, h = hz(ctx); H.holdGate(h, H.nearestGate(h, ctx.f.x, ctx.f.y)); },
  crossbow_scarecrow(ctx) { const { hz: H } = ctx.api, h = hz(ctx); H.quietSlit(h, H.nearestSlit(h, ctx.f.x, ctx.f.y)); },
  cave_grub(ctx) { ctx.api.hz.settleRoof(hz(ctx), ctx.f.x, ctx.f.y); },
  glow_bat(ctx) { ctx.api.hz.hangLantern(hz(ctx), ctx.f.x, ctx.f.y); },
  moon_moth(ctx) { ctx.api.hz.thinFog(hz(ctx), ctx.f.x, ctx.f.y); },
  tower_rook(ctx) { ctx.api.hz.calmStorm(hz(ctx)); },
  static_sprite(ctx) { const { hz: H } = ctx.api, h = hz(ctx); H.chargeRod(h, H.nearestRod(h, ctx.f.x, ctx.f.y)); },
};

// ---------- TICK: every moment, chasing or not (true: it does nothing else this moment) ----------
export const TICK = {
  /** Asleep (the Bog maw: under the water, only its bubbles show) or a statue (the Gargoyle) until the creature comes
   * within `wake` px or hits it; the Bog maw sinks back once left alone `back` s. */
  sleeper(ctx) {
    const { f, info, d, api } = ctx;
    const s = mem(f);
    if (s.awake) {
      if (info.back && d > (info.wake || 120) * 1.6) {
        s.alone = (s.alone || 0) + (api.time - (s.last || api.time));
        if (s.alone > info.back) { s.awake = false; s.alone = 0; }
      } else s.alone = 0;
      s.last = api.time;
      if (s.awake) return false;
    }
    s.last = api.time;
    const hidden = info.sleepPose === "sleeping"; // (the Bog maw lies under the water; a statue stands, and a hit wakes it)
    if (d > (info.wake || 120) && !s.hit) {
      api.mark(info.sleepPose || "sleeping");
      if (hidden && !f.hidden) api.hide(true);
      return true;
    }
    s.awake = true; s.hit = false;
    api.mark(null);
    if (f.hidden) api.hide(false);
    f.nextAt = Math.max(f.nextAt || 0, api.time + 0.6); // (a moment to see it wake before it strikes)
    f.state = "chase";
    api.event({ kind: "foe-wake", x: f.x, y: f.y });
    return false;
  },
  /** The Lampshell comes up from the sand somewhere near the creature. */
  burrower(ctx) {
    const { f, me, api } = ctx;
    const s = mem(f);
    if (!f.hidden || !s.upAt || api.time < s.upAt) return false;
    s.upAt = 0;
    const p = me ? spotNear(ctx, me, 70, 120) : null;
    if (p) api.teleport(p.x, p.y);
    api.hide(false);
    api.mark(null);
    api.event({ kind: "foe-burrow", x: f.x, y: f.y });
    f.nextAt = Math.max(f.nextAt || 0, api.time + 1); // (up, it takes a moment before its next lob: never a throw the instant it shows)
    return false;
  },
  /** The Shield guard turns to face the creature slowly (90° a second): circle round it to hit it from behind. */
  shield_guard(ctx, h) {
    const { f, me, api } = ctx;
    if (!me) return false;
    const s = mem(f), want = Math.atan2(me.y - f.y, me.x - f.x);
    if (s.ang == null) s.ang = want;
    const diff = ((want - s.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI, turn = (Math.PI / 2) * h;
    s.ang += Math.max(-turn, Math.min(turn, diff));
    api.mark("shield");
    return false;
  },
  /** A planted banner: the foes in its ring are tougher (their defence × `guard`) while it stands. */
  banner(ctx) {
    const { f, info, api } = ctx;
    for (const o of api.foes()) {
      if (o === f || o.kind === "banner") continue;
      if (o.baseDef == null) o.baseDef = o.def;
      const inside = near(o, f) < (info.ring || 70);
      if (inside) o.bannered = f.id; else if (o.bannered === f.id) o.bannered = null;
      if (!o.bannered) o.def = o.baseDef;
      else if (o.bannered === f.id) o.def = Math.round(o.baseDef * (info.guard || 1.6));
    }
    return false;
  },
  /** The Moon moth drags the nearest fog bank after it as it flies (advhazards.js pullFog). */
  moon_moth(ctx) {
    const { f, api } = ctx;
    const s = mem(f);
    if (api.time >= (s.fogAt || 0)) { s.fogAt = api.time + 2.5; api.hz.pullFog(hz(ctx), f.x, f.y, 3); }
    return false;
  },
};

// ---------- HURT: as it is hit (ctx.dmg may change; 0 blocks; ctx.from is where the blow came from) ----------
export const HURT = {
  /** A sleeper hit in its sleep wakes at once. */
  sleeper(ctx) { mem(ctx.f).hit = true; },
  /** The Shield guard's shield: hits from in front take 80% less. */
  shield_guard(ctx) {
    const s = mem(ctx.f);
    if (s.ang != null && fromFront(ctx.f, ctx.from, s.ang, ctx.info.frontDeg || 75)) { ctx.dmg *= 1 - (ctx.info.frontCut || 0.8); ctx.api.event({ kind: "foe-shield", x: ctx.f.x, y: ctx.f.y }); }
  },
  /** The Geode beetle, curled up for its roll: hits from the front bounce off. */
  geode_beetle(ctx) {
    const { f, me } = ctx;
    if (f.act && f.act.move === "geode_roll" && me && fromFront(f, ctx.from, Math.atan2(me.y - f.y, me.x - f.x), 70)) ctx.dmg *= 1 - (ctx.info.frontCut || 0.85);
  },
  /** The Word Collector takes only a share of each hit while one of his jars stands; at the last blow he flees. */
  collector(ctx) {
    const { f, api, info } = ctx;
    if (api.foes().some((o) => o.kind === "collector_jar" && !o.leave)) { ctx.dmg *= info.guarded || 0.15; api.mark("guarded"); }
    else api.mark(null);
    if (ctx.dmg >= f.hp && info.flee) api.event({ kind: "say", text: info.flee, x: f.x, y: f.y, flee: true });
  },
};

// ---------- ELITES: the "Fog-crowned" (the plan, 6.3): multipliers, a tint, and their own tick and hurt ----------
const BASE = { hp: 2.6, atk: 1.4, letters: 3 };
/** When the director may crown a foe (the engine reads these through advfoes.js rollElite). */
export const ELITE_RULES = { from: 1.66, chance: 0.18, cost: 6, item: 0.2 };
const every = (ctx, key, s, fn) => { const m = mem(ctx.f); if (ctx.api.time >= (m[key] || 0)) { m[key] = ctx.api.time + s; fn(); } };
export const ELITES = {
  /** Leaves burning ground behind it. */
  ember: { ...BASE, name: "Ember-crowned", look: { tint: "#f9c22b" },
    tick(ctx) { every(ctx, "fireAt", 1.2, () => ctx.api.fire(ctx.f.x, ctx.f.y - HIT_UP, 14, 3, 3)); } },
  /** Slow water pools round it. */
  tide: { ...BASE, name: "Tide-crowned", look: { tint: "#8ff8e2" },
    tick(ctx) { every(ctx, "poolAt", 2, () => ctx.api.puddle(ctx.f.x, ctx.f.y - HIT_UP, 34, 2.4)); } },
  /** A spark jumps after each attack: a second small mark where the creature is now. */
  spark: { ...BASE, name: "Spark-crowned", look: { tint: "#fbff86" },
    tick(ctx) {
      const { f, api } = ctx, s = mem(f);
      if (f.act && f.act.move !== "spark_chain" && !s.chainDue) s.chainDue = api.time + (f.act.dur - f.act.t) + 0.1;
      if (s.chainDue && !f.act && api.time >= s.chainDue) { s.chainDue = 0; const keep = f.nextAt; f.nextAt = 0; api.attack("spark_chain"); f.nextAt = Math.max(keep, f.nextAt); }
    } },
  /** Heals the foes near it: a moss ring at its feet. Never a guardian: 3% of a guardian's health a second outheals the
   *  player (the items team's run sim: a Geode warden held at full for 5 minutes), so near an awake guardian it lays no ring
   *  and mends only the common foes beside it. */
  grove: { ...BASE, name: "Grove-crowned", look: { tint: "#9cdb43" },
    tick(ctx) {
      const { f, api } = ctx, R = 90, near = (o) => Math.hypot(o.x - f.x, o.y - f.y) < R;
      if (!api.foes().some((o) => o.guardian && Math.hypot(o.x - f.x, o.y - f.y) < R + 80)) { every(ctx, "ringAt", 4, () => api.ring(f.x, f.y - HIT_UP, R, 4, 3)); return; }
      every(ctx, "mendAt", 1, () => { for (const o of api.foes()) if (!o.guardian && o.hp < o.max && near(o)) o.hp = Math.min(o.max, o.hp + o.max * 0.03); });
    } },
  /** Throws a fifth of each hit back at the creature (never through the shield). */
  stone: { ...BASE, name: "Stone-crowned", look: { tint: "#c7cfcc" },
    hurt(ctx) { if (ctx.dmg > 0 && !ctx.burn) ctx.api.hurtMe(ctx.dmg * 0.2, { element: "stone" }); } },
  /** Fades between its attacks: hard to see, and it takes half while faded. */
  dusk: { ...BASE, name: "Dusk-crowned", look: { tint: "#a884f3" },
    tick(ctx) { const f = ctx.f; const faded = !f.act && ctx.api.time - (mem(f).lastAct || 0) > 1.5; if (f.act) mem(f).lastAct = ctx.api.time; ctx.api.mark(faded ? "faded" : null); },
    hurt(ctx) { if (ctx.f.mark === "faded") ctx.dmg *= 0.5; } },
};
export const ELITE_IDS = Object.keys(ELITES);

// ---------- the second set of foes and the new bosses (prototypes adv_foes_new, adv_bosses_new) ----------
Object.assign(ROLES, FOES2_ROLES, BOSS_ROLES, MINI_ROLES, SILAT_ROLES, TIDE_ROLES, PAGE_ROLES, FIRE_ROLES, STORM_ROLES, GEODE_ROLES, HALVES_ROLES, HEAR_ROLES, JUNK_ROLES, TALE_ROLES);
Object.assign(AFTER, FOES2_AFTER, BOSS_AFTER, MINI_AFTER, SILAT_AFTER, TIDE_AFTER, PAGE_AFTER, FIRE_AFTER, STORM_AFTER, GEODE_AFTER, HALVES_AFTER, HEAR_AFTER, TALE_AFTER);
Object.assign(TICK, FOES2_TICK, BOSS_TICK, MINI_TICK, SILAT_TICK, TIDE_TICK, PAGE_TICK, FIRE_TICK, STORM_TICK, GEODE_TICK, HALVES_TICK, HEAR_TICK, JUNK_TICK, TALE_TICK);
/** What goes with a boss as it is beaten. */
export const GONE = { ...FIRE_GONE };
Object.assign(HURT, FOES2_HURT, BOSS_HURT, MINI_HURT, SILAT_HURT, TIDE_HURT, PAGE_HURT, FIRE_HURT, STORM_HURT, GEODE_HURT, HALVES_HURT, HEAR_HURT, JUNK_HURT, TALE_HURT);
Object.assign(BEATEN, FOES2_BEATEN, MINI_BEATEN);
