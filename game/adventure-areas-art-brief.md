# Adventure mode: every area's art brief (for the asset chat)

From the areas team (adv-areas), 2026-12-11. Everything here is drawn in Aseprite on **Resurrect 64** to
**game/ART-STYLE.md**, by the asset chat only (the owner's rule). It covers every area after Willow falls, in run order,
then the pieces every area shares (the Waystone beam, chests, shrines and places, doors, secrets and puzzles). The
plan behind it is game/ADVENTURE-PLAN.md sections 4, 4.1, 4.2, 6.4, 6.6, 7.1 and 9; the foes of each area are in
game/adventure-foes-art-brief.md (the foes team's).

**Nothing is blocked.** The game already plays every area with stand-ins: each new ground is drawn with an existing
tile, each new prop with an existing prop (the *stand-in* column), until its picture lands. When a piece is committed,
tell the areas session ("Adventure: every area, door, secret and puzzle") the commit and it switches the piece on.

**The owner's rules that shape this art.**
- Each area must look clearly different from every other (ADVENTURE-PLAN 4.2). Its ground and props are built
  around the foes that live there (6.6): the *story* column says which foe a piece belongs to. No foe-story text in
  the game (decision 17 C), so these pieces tell it.
- New ground and props match the original grass, dirt and water tiles (2026-11-28). Ground has no outline.
- Phones first: everything must read at 1x on a 412 px-wide screen.

**Formats** (as `web/game-art/battle/terrain/README.md`, which the game's map drawing reads):
- **Ground**: `web/game-art/battle/terrain/<id>.png`, 64x64, the 16 corner tiles of the dual grid (tile 0 empty; mask = NW 1, NE 2,
  SW 4, SE 8), and `<id>_fill.png`, 64x16, 4 fill tiles. *Square* ground keeps tile-shaped edges, like `stone_floor`;
  the rest have smooth outlines like grass. *Animated* ground (water) also has `<id>_anim.png` (256x64, 4 frames of
  the corner sheet) and `<id>_fill_anim.png` (64x64), like `shallows`.
- **Props**: `web/game-art/battle/terrain/prop_<id>.png`, one strip of cells of the given size, looks first then frames (look 0's
  frames, then look 1's...). Each stands on the bottom edge of its footprint (in tiles), centred, with its own soft
  ground shadow. May be drawn mirrored.
- **Decals**: `web/game-art/battle/terrain/decal_<id>.png`, 64x16, 4 variants of 16x16, flat on the ground, never blocking.
- **Effects** (air and hazard): `web/game-art/adventure/fx/<file>`; **things** (what the player walks up to or that changes): `web/game-art/adventure/things/<file>`.
  Frames side by side in one row; the sizes are given per piece.
- Sources: `game/art-src/adventure/` or `game/art-src/terrain/aseprite/` (one .aseprite per PNG, same name).

---

## 1. Lantern bay shore

Always dusk on the outer coast past Lantern Cove's point: dunes, tide flats, black wreck-rocks, rock pools, the stumps of the drowned Old Harbour, and a line of old beacon cairns along the cliff. The fog took the word for light: the cove's tower (seen across the water, not on this map) went dark and its lantern glass washed up here, where the Lampshells wear it. Navy water, pale sand, sea-glass green, small amber sparks of broken glass. Lou's boat, the Little Gull, lies wrecked on the flats (World Bible 4.1).

- **Feel:** the coast the light can't reach. **Light:** dusk. **Weather:** rain. **Sound:** surf, a buoy bell clanking off-beat, gull cries that stop halfway.
- **Colours to lean on:** #0b5e65, #0b8a8f, #30e1b9, #ab947a, #e6904e, #f9c22b.
- **Foes that live here:** lampshell, tide_jelly, fog_gull (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): dusk, high tide, night.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `wet_sand` | Wet sand (in the style of `sand`) | smooth | sand | lampshell |
| `shingle` | Shingle | smooth | dirt |  |
| `rock_pool` | Rock pool (in the style of `shallows`) | smooth, animated 4 frames | shallows | tide_jelly |
| `kelp_bed` | Kelp bed (in the style of `mud`) | smooth, animated 4 frames | mud |  |

**Landmark** (`web/game-art/battle/terrain/prop_old_harbour.png`)

- `old_harbour`: The drowned Old Harbour, 64x80, footprint 4, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `mooring_post` | Mooring post | 16x32 | 1 | 1 | 1 | pillar | fog_gull |
| `harbour_stump` | Harbour stump | 16x32 | 1 | 1 | 1 | pillar | fog_gull |
| `wreck_rock` | Black wreck-rock | 32x32 | 2 | 1 | 2 | rock_big |  |
| `net_pole` | Net pole | 16x48 | 1 | 1 | 1 | lamp_post | fog_gull |
| `lobster_pot` | Lobster pot | 16x16 | 1 | 1 | 2 | crate |  |
| `rowboat` | Beached rowboat | 48x32 | 3 | 1 | 2 | log_fallen |  |
| `driftwood_arch` | Driftwood arch | 32x32 | 2 | 1 | 1 | pillar_fallen |  |
| `gull_nest` | Gull nest | 16x16 | 1 | 1 | 1 | bush_dry | fog_gull |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `sea_glass` on wet_sand, sand, shingle (story: lampshell); stand-in `shells`.
- `broken_lantern` on wet_sand, sand, shingle (story: lampshell); stand-in `pebbles`.
- `sand_mound` on wet_sand, sand (story: lampshell); stand-in `pebbles`.

**Air** (`web/game-art/adventure/fx/`)

- `spray`: reuse Willow's `fx/spray.png` (192x32, 6 frames); nothing new.
- `gull_shadow.png`: 32x16, 1 frame: a soft shadow of a gull in flight (#2e222f, the game draws it at 30% and slides it over the ground).
- `lamp_glow.png`: 128x32, 4 frames of 32x32: a warm lamp halo, #f9c22b to #e6904e, see-through edges, a slow flicker; drawn on lamps the player relights.

**Hazard: tide** (`web/game-art/adventure/fx/` unless it says things/)

- `tide_foam.png`: 64x16, 4 frames of 16x16: the foam edge where the tide meets the sand, tiled along the edge of the flooded tiles; frame 0 is the 5 s warning (a thin white line), 1-3 the breaking surf. The flood itself is drawn with the `shallows` art over the low ground.

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Placed by its secrets** (`web/game-art/battle/terrain/prop_<id>.png`; not scattered, so no stand-in shows until the secret is built)

- `beacon_cairn`: Beacon cairn, 16x32, footprint 1, 1 frame; a second look after it (lit, ringing, opened): put it after the first, as a second variant.
- `little_gull`: The Little Gull, Lou's wreck, 64x32, footprint 4, 1 frame.

**Secret entrance** (`web/game-art/adventure/things/`)

- `sunken_stair.png`: 96x32, 3 frames of 32x32: stone steps down into the Old Harbour's customs cellar, (1) under water at high tide, a dark square under ripples, (2) the water gone at low tide, wet steps showing, (3) open, a lantern glow from below.
- `dug_mound.png`: 32x16, 2 frames of 16x16: a Lampshell's sand mound, (1) whole, (2) dug open with something glinting.

---

## 2. Ember springs

Hot springs in ash crags under a dark cliff: teal mineral pools, lava on the far side, steam vents, and terraces of old potters' kilns. The Collector has taken the kilns: stacks of his unfinished jars stand on every terrace. Orange glow from below, through steam; charcoal, ash grey, ember orange and the springs' cool teal. The vents breathe out of turn since the counting song was lost: they hiss and glow, then burst (World Bible 4.3).

- **Feel:** the fires that lost their rhythm. **Light:** warm. **Weather:** steam. **Sound:** slow deep breathing from the vents, hiss and crackle.
- **Colours to lean on:** #3e3546, #625565, #b33831, #fb6b1d, #f9c22b, #0b5e65, #0b8a8f.
- **Foes that live here:** cinder_newt, ember_tick, vent_toad (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): steam, burnt, night.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `cooled_crust` | Cooled crust | smooth | dirt | cinder_newt |
| `mineral_pool` | Mineral spring (in the style of `spring`) | smooth, animated 4 frames | spring |  |

**Landmark** (`web/game-art/battle/terrain/prop_lava_fall.png`)

- `lava_fall`: Lava fall, 96x96, footprint 6, 4 frames (a slow loop). The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `crag` | Crag | 32x32 | 2 | 1 | 2 | rock_big_cracked |  |
| `basin_rim` | Basin rim | 32x16 | 2 | 1 | 1 | rock_big_flat |  |
| `charred_shrub` | Charred shrub | 16x16 | 1 | 1 | 1 | bush_dry | cinder_newt |
| `kiln` | Potters' kiln | 32x32 | 2 | 1 | 2 | well |  |
| `jar_stack` | Stack of unfinished jars | 16x32 | 1 | 1 | 2 | barrel | jar_keeper |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `coal_bed` on ash (story: ember_tick); stand-in `cinders`.

**Air** (`web/game-art/adventure/fx/`)

- `embers.png`: 16x4, 4 frames of 4x4: a rising spark (#f9c22b, #fb6b1d), like Willow's firefly.
- `heat_shimmer.png`: 128x32, 4 frames of 32x32: faint wavy see-through lines, drawn over the hottest ground.
- `steam_column.png`: 96x48, 6 frames of 16x48: a column of steam rising and spreading (#c7dcd0 to #9babb2, see-through); also the vent's burst.

**Hazard: vents** (`web/game-art/adventure/fx/` unless it says things/)

- `steam_vent.png`: web/game-art/adventure/things/, 64x16, 4 frames of 16x16: a crack in the crust, (0) quiet, (1) hissing and glowing (#fb6b1d), the warning, 1.5 s, (2) bursting (the steam column rises from it), (3) quieted for good: cracked shut and grey, after its Vent toad is beaten.

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Secret entrance** (`web/game-art/adventure/things/`)

- `lava_tube.png`: 128x32, 4 frames of 32x32: a hole in the crust full of glowing lava, (1) hot, (2-3) cooling dark while a real card is answered beside it, (4) cool, an open tube going down.
- `bathhouse_door.png`: 96x32, 3 frames of 32x32: the old bathhouse door in the crag, (1) shut, the counting song carved over it half gone, (2) the carving glowing, (3) open.
- `jar_kiln.png`: 192x48, 4 frames of 48x48: the biggest kiln, the vault of his new empty jars: (1) shut, (2) the door glowing, (3) open, full of empty jars, (4) the jars broken, letters pouring out.

---

## 3. Stormwatch tarn

A high moor round a dark tarn under a rock wall: heather, peat, wet slate, ruined watchtowers, iron rods in the heather, and a great bell in the tallest tower. Grey-blue light, white lightning; slate, heather brown-purple, storm blue, spark yellow. The bottled Marid leaks wild, nameless storms; the rods still take the strikes (World Bible 4.4).

- **Feel:** the watch with no one to call it. **Light:** dusk. **Weather:** storm. **Sound:** wind across the heather, a cracked bell, thunder.
- **Colours to lean on:** #323353, #484a77, #4d65b4, #676633, #a2a947, #f9c22b.
- **Foes that live here:** static_sprite, storm_ram, tower_rook (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): rain, thunder, mist.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `heather` | Heather (in the style of `tall_grass`) | smooth | tall_grass | storm_ram |
| `peat` | Peat (in the style of `mud`) | smooth | mud |  |
| `slate_shelf` | Slate shelf (in the style of `high`) | square | high |  |
| `tarn_shallows` | Tarn shallows (in the style of `shallows`) | smooth, animated 4 frames | shallows |  |

**Landmark** (`web/game-art/battle/terrain/prop_great_watchtower.png`)

- `great_watchtower`: Great watchtower with the great bell, 48x112, footprint 3, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `watchtower_ruin` | Ruined watchtower | 32x64 | 2 | 1 | 2 | pillar | tower_rook |
| `bent_pine` | Wind-bent pine | 32x64 | 2 | 1 | 1 | pine_dead |  |
| `cairn` | Cairn | 16x32 | 1 | 1 | 1 | stalagmite |  |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `heather_ring` on heather (story: storm_ram); stand-in `tuft`.

**Air** (`web/game-art/adventure/fx/`)

- `slanting rain`: drawn by the game in lines; no art.
- `mist.png`: 64x32, 1 frame: a soft see-through patch of mist, dithered edge (#9babb2).
- `flash`: the screen flash is drawn by the game; no art.

**Hazard: lightning** (`web/game-art/adventure/fx/` unless it says things/)

- `strike_mark.png`: 128x32, 4 frames of 32x32: the warning on the ground, a crackling ring that closes in (#8fd3ff, #ffffff).
- `bolt.png`: 96x96, 3 frames of 32x96: the bolt coming down (the bottom of the frame is the ground point).
- `iron_rod.png`: web/game-art/adventure/things/, 32x48, 2 frames of 16x48: an old iron lightning rod on a stone foot, (1) plain, (2) charged and glowing after it takes a strike.

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Placed by its secrets** (`web/game-art/battle/terrain/prop_<id>.png`; not scattered, so no stand-in shows until the secret is built)

- `tower_bell`: Watch bell, 16x32, footprint 1, 1 frame; a second look after it (lit, ringing, opened): put it after the first, as a second variant.
- `carved_slate`: Carved slate, 16x16, footprint 1, 1 frame.

**Secret entrance** (`web/game-art/adventure/things/`)

- `bells`: the bell puzzle uses the props tower_bell (alt: ringing) and carved_slate, below; nothing else.

---

## 4. Crystal grotto

Deep caves under the hills where every crystal is a word gone hard. Always dark, lit only by crystals (blue and pink) and glow bats; deep navy, cyan, rose. Still pools, glowing moss. Deep in it are fresh ink marks and a Quill knight's lines heading down: the Collector's makings are digging toward the Wellspring (World Bible 4.5).

- **Feel:** the dark under the hill. **Light:** dark. **Weather:** drips. **Sound:** drips, and a hum that changes note past each crystal.
- **Colours to lean on:** #323353, #484a77, #4d9be6, #8fd3ff, #cf657f, #f68181.
- **Foes that live here:** geode_beetle, glow_bat, crystal_lurker (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): dark, flooded, deep.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `crystal_floor` | Crystal floor (in the style of `crystals`) | smooth | crystals | geode_beetle |
| `still_pool` | Still pool (in the style of `shallows`) | smooth, animated 4 frames | shallows |  |
| `glow_moss` | Glow-moss | smooth | tall_grass | glow_bat |

**Landmark** (`web/game-art/battle/terrain/prop_geode_chamber.png`)

- `geode_chamber`: Geode chamber, 96x80, footprint 6, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `stalactite` | Stalactite | 16x32 | 1 | 1 | 1 | stalagmite |  |
| `geode` | Geode | 32x32 | 2 | 1 | 2 | rock_big_cluster | geode_beetle |
| `glow_thread` | Glow-worm threads | 16x32 | 1 | 1 | 1 | crystal | glow_bat |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `ink_marks` on cave_floor, crystal_floor (story: quill_knight); stand-in `pebbles`.

**Air** (`web/game-art/adventure/fx/`)

- `drips.png`: 32x16, 4 frames of 8x16: a drop forming, falling and splashing (also used in the Sunken dungeon).
- `crystal_glint.png`: 32x8, 4 frames of 8x8: a star glint on a crystal.

**Hazard: dark** (`web/game-art/adventure/fx/` unless it says things/)

- `dark`: the darkness and the circle of light round the player are drawn by the game; lit crystals reuse `crystal_glint`; nothing new.

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Placed by its secrets** (`web/game-art/battle/terrain/prop_<id>.png`; not scattered, so no stand-in shows until the secret is built)

- `singing_crystal`: Singing crystal, 16x32, footprint 1, 3 frames.

**Secret entrance** (`web/game-art/adventure/things/`)

- `ink_shaft.png`: 64x32, 2 frames of 32x32: where the makings dig down, a hole ringed with fresh ink and a Quill knight's lines, (1) as found, (2) open, a ladder of ink-stained rungs.

---

## 5. Mistmere

The fog marsh at the edge of the Forgetting, the way the fog first came: black water, boardwalks, reeds, moon lilies, glowing blue caps, and the ring of standing stones where the Wayfarers met (each stone a Waystone to another land). Dim violet light; violet, black water, moon white, mushroom blue. Fog banks roll through; wisps blink (World Bible 4.6).

- **Feel:** where the wisps lost their places. **Light:** night. **Weather:** fog. **Sound:** almost none: muffled steps, the music drops away, a far bell.
- **Colours to lean on:** #45293f, #6b3e75, #a884f3, #c7dcd0, #ffffff, #4d9be6.
- **Foes that live here:** lure_wisp, bog_maw, moon_moth (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): fog, moonlit, drowned.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `marsh` | Marsh (in the style of `mud`) | smooth | mud |  |
| `boardwalk` | Boardwalk | square | wood_floor | bog_maw |
| `reed_bed` | Reed bed (in the style of `tall_grass`) | smooth | tall_grass |  |
| `black_water` | Black water (in the style of `deep_water`) | smooth, animated 4 frames | deep_water | bog_maw |

**Landmark** (`web/game-art/battle/terrain/prop_stone_ring.png`)

- `stone_ring`: Ring of standing stones, 96x64, footprint 6, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `standing_stone` | Standing stone | 16x48 | 1 | 1 | 2 | pillar |  |
| `broken_arch` | Broken arch | 48x48 | 3 | 1 | 1 | pillar_fallen |  |
| `blue_caps` | Blue caps | 16x16 | 1 | 1 | 1 | mushroom |  |
| `sunken_statue` | Sunken statue | 16x32 | 1 | 1 | 1 | statue_gargoyle |  |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `moon_lily` on marsh, black_water, still_pool (story: moon_moth); stand-in `lily_pads`.

**Air** (`web/game-art/adventure/fx/`)

- `fog_tile.png`: 64x64, 1 frame: a tileable see-through fog texture, dithered (#c7dcd0 at the heart, #a884f3 at the edges); the game shapes it into drifting banks.
- `wisps.png`: 64x16, 4 frames of 16x16: a small will-o'-wisp light, bobbing (also the Quiet Market and the Lost Steps).
- `moon glow`: drawn by the game; no art.

**Hazard: fog** (`web/game-art/adventure/fx/` unless it says things/)

- `fog banks`: the fog_tile above; nothing more.

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Placed by its secrets** (`web/game-art/battle/terrain/prop_<id>.png`; not scattered, so no stand-in shows until the secret is built)

- `half_jar`: The half jar, 16x32, footprint 1, 1 frame.

**Secret entrance** (`web/game-art/adventure/things/`)

- `hum_stone.png`: 64x48, 4 frames of 16x48: a stone of the ring with a carved Muffle glyph, (1) quiet, (2-3) humming (the glyph glows #a884f3), (4) lit for good.
- `drowned_waystone.png`: 128x48, 4 frames of 32x48: the one stone that still remembers its road (the road to the Archive), (1) sunk to its shoulders in black water, (2-3) rising, (4) standing and glowing; the Archive door rises from it.

---

## 6. Sunken dungeon

The cellars under the old North Road and the Name Vault below them, where the Muffles carved the names of everyone who had gone. The names went blank; the gargoyle spouts forgot they were spouts and flood the halls. Wet grey stone, moss, torch orange, black water; three-wide passages between walls and pillars, crossed by iron water gates that open and shut with a clank (World Bible 4.7).

- **Feel:** the names under the road. **Light:** dim. **Weather:** drips. **Sound:** a low murmur, almost words; dripping; chains.
- **Colours to lean on:** #3e3546, #625565, #9babb2, #fb6b1d, #547e64.
- **Foes that live here:** empty_helm, grate_rats, gargoyle (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): torchlit, flooded, dark.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `flooded_floor` | Flooded floor (in the style of `shallows`) | smooth, animated 4 frames | shallows | gargoyle |
| `drain_grate` | Drain grate | square | cobbles | grate_rats |

**Landmark** (`web/game-art/battle/terrain/prop_name_wall.png`)

- `name_wall`: The name wall, 96x64, footprint 6, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start. It has a second look after the first (one name come back on the wall), side by side.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `drowned_candles` | Drowned candles | 16x16 | 1 | 1 | 1 | brazier |  |
| `gargoyle_spout` | Gargoyle spout | 16x32 | 1 | 1 | 1 | statue_gargoyle | gargoyle |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `footprints` on stone_floor, flooded_floor (story: empty_helm); stand-in `crack`.

**Air** (`web/game-art/adventure/fx/`)

- `torch flicker`: the wall torches already exist (`ornament_torch.png`); nothing new.
- `drips`: Crystal grotto's drips.png.
- `dust.png`: 16x4, 4 frames of 4x4: a floating dust mote (also the Echo mines).

**Hazard: gates** (`web/game-art/adventure/fx/` unless it says things/)

- `water_gate.png`: web/game-art/adventure/things/, 80x32, 5 frames of 16x32: one tile of an iron portcullis across a passage, (1) open (raised, only its bottom edge shows), (2-3) dropping (the 2 s clank), (4) shut, (5) held open for good: rusted up, a chewed chain. A gate across 3 tiles draws 3 of these side by side (east-west), or turned for north-south passages: please also draw `water_gate_v.png`, 80x32, the same seen from the side.

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Secret entrance** (`web/game-art/adventure/things/`)

- `loose_grate.png`: 48x16, 3 frames of 16x16: a floor grate, (1) set, (2) rattling, (3) lifted aside, a ladder going down.

---

## 7. Old fort

The Muffles' old hill fort, the one place the Collector has taken outright: his violet banners fly from it, carts of jars leave for the Archive, the signal horns blare static. Dusk and torches; grey stone, violet banners, red wax seals. Arrow slits in the walls glint before they shoot (World Bible 4.8).

- **Feel:** the Collector's stronghold. **Light:** dusk. **Weather:** wind. **Sound:** banners snapping, a horn's crackling noise.
- **Colours to lean on:** #625565, #9babb2, #6b3e75, #905ea9, #ae2334, #e83b3b.
- **Foes that live here:** banner_bearer, crossbow_scarecrow, shield_guard (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): dusk, burnt, night.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `broken_flags` | Broken flagstones (in the style of `cobbles`) | square | cobbles |  |
| `rubble` | Rubble | smooth | dirt | shield_guard |
| `scorched_floor` | Scorched floor | smooth | ash |  |

**Landmark** (`web/game-art/battle/terrain/prop_keep_banner.png`)

- `keep_banner`: The Collector's keep, 64x112, footprint 4, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `collector_banner` | The Collector's banner | 16x48 | 1 | 1 | 1 | banner | banner_bearer |
| `jar_cart` | Cart of jars | 32x32 | 2 | 1 | 1 | cart | jar_keeper |
| `signal_horn` | Signal horn | 32x32 | 2 | 1 | 1 | statue |  |
| `straw_target` | Straw target | 16x32 | 1 | 1 | 1 | scarecrow | crossbow_scarecrow |
| `broken_gate` | Broken gate | 48x32 | 3 | 1 | 1 | pillar_fallen |  |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `dropped_shield` on broken_flags, rubble, dirt, grass (story: shield_guard); stand-in `rubble`.

**Air** (`web/game-art/adventure/fx/`)

- `flag_flutter.png`: 64x16, 4 frames of 16x16: a small torn violet pennant flapping (set on walls).
- `ash`: Ember springs' embers.png in grey: `ash.png` 16x4, 4 frames of 4x4 (#9babb2, #625565).

**Hazard: slits** (`web/game-art/adventure/fx/` unless it says things/)

- `arrow_slit.png`: web/game-art/adventure/things/, 48x16, 3 frames of 16x16: a slit in a fort wall, (1) dark, (2) a glint inside (the warning), (3) boarded up: quiet for good after its Crossbow scarecrow is beaten.
- `crossbow_bolt.png`: 16x8, 1 frame: a bolt in flight, pointing right (the game turns it).

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Secret entrance** (`web/game-art/adventure/things/`)

- `postern.png`: 48x32, 3 frames of 16x32: a small door hidden in a wall, into the map room, (1) looks like wall with a crack, (2) the outline shows, (3) open.
- `ledger.png`: 16x16, 1 frame: the quartermaster's ledger lying open (a story page).

---

## 8. Echo mines

Collapsed tunnels with rails and timber props, joined to the Crystal grotto's west end. Lanterns make pools of yellow in the dark; brown rock, rusted rails, lantern yellow, chalk white. The miners' chalk arrows still point the way home. Runaway carts come down the rails; cracked roofs drop rocks (World Bible 4.9).

- **Feel:** the mines that echo the wrong thing. **Light:** dark. **Weather:** dust. **Sound:** your own footsteps coming back a moment late; rails creaking.
- **Colours to lean on:** #4c3e24, #9e4539, #cd683d, #f9c22b, #c7dcd0, #625565.
- **Foes that live here:** echo_bat, cave_grub, ore_slinger (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): lanterns, collapsed, flooded.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `rails` | Rails | square | cobbles |  |
| `timber_floor` | Timber floor | square | wood_floor |  |
| `ore_rock` | Ore vein (in the style of `high`) | smooth | high | ore_slinger |

Rails: the track's centre line runs through the tile centres, so corner tiles 3 and 12 hold the two halves of an east-west track, 5 and 10 of a north-south one; the others are its bends and ends.

**Landmark** (`web/game-art/battle/terrain/prop_great_shaft.png`)

- `great_shaft`: The great shaft, 80x80, footprint 5, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `mine_cart` | Mine cart | 32x24 | 2 | 1 | 1 | cart |  |
| `timber_prop` | Timber prop | 16x48 | 1 | 1 | 1 | pillar | echo_bat |
| `ore_heap` | Ore heap | 32x16 | 2 | 1 | 1 | rock_big_flat | ore_slinger |
| `hook_lantern` | Lantern on a hook | 16x32 | 1 | 1 | 1 | lamp_post |  |
| `winch` | Winch | 32x32 | 2 | 1 | 1 | well |  |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `chalk_arrow` on timber_floor, cave_floor, rubble (story: echo_bat); stand-in `crack`.

**Air** (`web/game-art/adventure/fx/`)

- `dust_motes`: the Sunken dungeon's dust.png.
- `lantern swing`: the hook_lantern prop with lamp_glow; nothing new.

**Hazard: carts** (`web/game-art/adventure/fx/` unless it says things/)

- `runaway_cart.png`: web/game-art/adventure/things/, 128x24, 4 frames of 32x24: an ore cart rolling (wheels turn, ore bounces), facing right.
- `rail_spark.png`: 48x16, 3 frames of 16x16: the rails shaking and sparking (the 2 s warning, drawn along the line).
- `rockfall.png`: 128x32, 4 frames of 32x32: (1) a crack and dust falling (the warning shadow), (2) the shadow grown, (3) the rock landing, (4) rubble.
- `roof_settled.png`: 16x16, 1 frame: a timber brace under a crack (a spot settled for good after its Cave grub is beaten).

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Secret entrance** (`web/game-art/adventure/things/`)

- `collapsed_shaft.png`: 96x32, 3 frames of 32x32: a fallen-in shaft, (1) rubble, (2) partly cleared, (3) open with a ladder.

---

## 9. The Archive

The Word Collector's hall in the heart of the fog: shelves rising out of sight, thousands of jars each glowing softly with a sleeping word, every label in his careful hand. Purple dark, lit only by the jars (every colour, faint); ink black and violet. A clock ticks; his desk stands in the reading hall (World Bible 4.10).

- **Feel:** the Collector's house. **Light:** purple. **Weather:** none. **Sound:** silence, a clock ticking, a pen scratching somewhere.
- **Colours to lean on:** #2e222f, #45293f, #6b3e75, #a884f3, #c7dcd0, #ae2334.
- **Foes that live here:** index_mites, shelf_golem (and the Collector's makings everywhere).
- **Variants** (the same art, recoloured or rearranged by the game): jars, ink flood.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `ink_boards` | Ink-stained boards | square | wood_floor |  |
| `parchment_floor` | Parchment floor | square | sand |  |
| `ink_pool` | Ink pool (in the style of `mud`) | smooth, animated 4 frames | mud | inkling |
| `shelf_wall` | Shelves (in the style of `dungeon_wall`) | square | dungeon_wall | shelf_golem |

**Landmark** (`web/game-art/battle/terrain/prop_reading_hall.png`)

- `reading_hall`: The reading hall of jars, 112x96, footprint 7, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `book_stack` | Book stack | 16x16 | 1 | 1 | 3 | crate |  |
| `word_jar` | Word jar | 16x32 | 1 | 4 | 1 | barrel | jar_keeper |
| `ladder` | Ladder | 16x48 | 1 | 1 | 1 | pillar |  |
| `giant_quill` | Giant quill | 16x64 | 1 | 1 | 1 | banner | quill_knight |
| `tall_clock` | Tall clock | 16x48 | 1 | 2 | 1 | pillar |  |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `ink_crumbs` on ink_boards, parchment_floor (story: index_mites); stand-in `pebbles`.
- `half_label` on ink_boards, parchment_floor (story: index_mites); stand-in `straw`.

**Air** (`web/game-art/adventure/fx/`)

- `floating letters`: reuse `adventure/letters.png`; nothing new.
- `jar_dust.png`: 32x8, 4 frames of 8x8: a pale sparkle off a word jar.

**Hazard: ink** (`web/game-art/adventure/fx/` unless it says things/)

- `ink_wave.png`: 64x56, 4 frames of 16x56: the crest of an ink wave rolling across the floor, tiled down the band (the 2 s warning is the floor darkening: drawn by the game).
- `falling_books.png`: 64x16, 4 frames of 16x16: books tipping off a shelf and landing in a heap (along the toppling line).

Every hazard warns at least a second before it acts (the owner's fairness rule): the warning frame must read clearly on a phone.

**Placed by its secrets** (`web/game-art/battle/terrain/prop_<id>.png`; not scattered, so no stand-in shows until the secret is built)

- `collector_desk`: The Collector's desk, 48x32, footprint 3, 1 frame.

---

## 10. The Quiet Market (hidden)

The Wayfarers' caravan: wagons in a ring with lanterns, stopped in a clearing in the fog, Hollin's wagon at the head and Lark singing in the middle. Warm lantern gold; wagon red, canvas cream, against violet fog. The clock stops here: nothing hurts you (World Bible 4.11).

- **Feel:** the caravan in the fog. **Light:** dusk. **Weather:** fog. **Sound:** Lark's song, soft, from the middle of the ring.
- **Colours to lean on:** #ae2334, #e83b3b, #fdcbb0, #f9c22b, #905ea9, #a884f3.
- **Variants** (the same art, recoloured or rearranged by the game): lanterns.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `packed_earth` | Packed earth | smooth | dirt |  |

**Landmark** (`web/game-art/battle/terrain/prop_hollin_wagon.png`)

- `hollin_wagon`: Hollin's wagon, hung with lanterns, 64x64, footprint 4, 4 frames (a slow loop). The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `caravan_wagon` | Caravan wagon | 48x48 | 3 | 1 | 1 | vendor_cart |  |

**Decals** (`web/game-art/battle/terrain/decal_<id>.png`, 64x16)

- `rug` on packed_earth; stand-in `rug`.

**Air** (`web/game-art/adventure/fx/`)

- `slow wisps`: Mistmere's wisps.png.

---

## 11. The Lost Steps (hidden)

The old pilgrim steps past the Overlook, up into snow toward the hills the fog came over; wisps sit on every step. At the top, the washing shrine where travellers rinsed muddled words (here you wash a Fog-touched item clean), and the view of where the fog came from. White and cold blue; snow, grey stone, violet wisps (World Bible 4.12).

- **Feel:** the road beyond the Overlook. **Light:** dusk. **Weather:** snow. **Sound:** wind over snow, small wisp chimes.
- **Colours to lean on:** #ffffff, #c7dcd0, #8fd3ff, #4d9be6, #a884f3.
- **Variants** (the same art, recoloured or rearranged by the game): snowfall, clear.

**Ground** (`web/game-art/battle/terrain/`)

| id | what | edges | stand-in | story |
|---|---|---|---|---|
| `worn_steps` | Worn steps (in the style of `cobbles`) | square | cobbles |  |

**Landmark** (`web/game-art/battle/terrain/prop_fog_view.png`)

- `fog_view`: Where the fog came from, 96x64, footprint 6, 1 frame. The one thing you see from across the map; the game puts it as far as it can from where you start.

**Props** (`web/game-art/battle/terrain/prop_<id>.png`)

| id | what | cell | footprint | frames | looks | stand-in | story |
|---|---|---|---|---|---|---|---|
| `broken_railing` | Broken railing | 32x16 | 2 | 1 | 1 | pillar_fallen |  |
| `milestone` | Carved milestone | 16x32 | 1 | 1 | 1 | pillar |  |

**Air** (`web/game-art/adventure/fx/`)

- `snowfall`: drawn by the game; no art.
- `wisps`: Mistmere's wisps.png.

**Placed by its secrets** (`web/game-art/battle/terrain/prop_<id>.png`; not scattered, so no stand-in shows until the secret is built)

- `washing_shrine`: The washing shrine, 32x48, footprint 2, 4 frames.

---

## Shared pieces (every area)

All in `web/game-art/adventure/things/` unless it says otherwise. Each sits on the bottom edge of its frame, centred.

**The Waystone beam** (the Waystone itself is done): `fx/waystone_beam.png`, 64x96, 4 frames of 16x96: the beam of
light rising from a lit Waystone into the sky, a slow shimmer (#ffffff, #8fd3ff, #a884f3 at the edges, see-through).

**Chests** (each: closed, opening 3 frames, open; cost and odds in ADVENTURE-PLAN 6.4). The satchel is done.

| file | cell | frames | what |
|---|---|---|---|
| `big_chest.png` | 32x24 | 5 | a Muffle travelling chest, iron bands and a word plate on the lid (two real cards open it) |
| `sealed_vault.png` | 32x32 | 6 | a stone vault door with a wax word seal; closed, 3 frames of the seal cracking, open, and an empty frame after |
| `muffle_cart.png` | 48x32 | 5 | a little trader's cart with three covered baskets; opening shows the three items on offer |
| `cloaked_chest.png` | 24x16 | 5 | a small chest wrapped in fog, nearly invisible until found (frame 0 is almost see-through) |

**Shrines and places** (ADVENTURE-PLAN 6.4 and 9)

| file | cell | frames | what |
|---|---|---|---|
| `word_shrine.png` | 32x32 | 4 | a small stone shrine with a word plate: idle, glow (in reach), used x2 |
| `brazier.png` | 16x32 | 4 | the brazier of challenge: cold, lit 3 frames (a loop) |
| `muffle_forge.png` | 32x32 | 4 | an anvil and bellows: idle, 3 frames of working |
| `scrap_pile.png` | 32x16 | 2 | a heap of broken bits: whole, taken |
| `cauldron.png` | 32x32 | 4 | a bubbling cauldron, a loop |
| `fog_altar.png` | 32x32 | 4 | a violet altar in fog: idle, 2 frames of pulsing, spent |
| `camp_fire.png` | 16x16 | 4 | the camp fire, a loop |
| `portal.png` | 32x48 | 6 | the way out to the next area once the guardian is beaten, a loop |

**Doors** (section 4.1; the choice screen shows two or three after each guardian)

| file | cell | frames | what |
|---|---|---|---|
| `door_arch.png` | 48x64 | 8 | the word-arch, an arch of light: rise 3, idle 3 (a loop), enter 2. The game writes the road's word on the plate and tints the light with the next area's colour |
| `door_fog.png` | 48x64 | 6 | the fogged mystery door: fog swirling where the arch is (a loop of 4), enter 2; no word |
| `door_sealed.png` | 48x64 | 6 | the sealed third door (once a run): an old wooden door with three wax seals, 3 frames of the seals breaking one by one (one per real card), opening 2 |
| `door_plate.png` | 40x12 | 1 | the blank word plate under each arch (the game writes on it) |

**Secrets and puzzles** (section 7.1; the honesty rules: real cards count right or wrong, puzzles with game words
never punish speed or a wrong step)

| file | cell | frames | what |
|---|---|---|---|
| `word_stone.png` | 16x32 | 3 | a standing stone with a word on it: dark, lit (answered), spent |
| `meaning_tile.png` | 16x16 | 3 | a floor tile with a meaning on it: plain, stood on, right (glows) |
| `glyph_door.png` | 32x48 | 5 | a stone door with four glyph slots: shut, 1-3 glyphs lit, open (the fifth frame) |
| `glyph_tile.png` | 16x16 | 4 | four Muffle glyphs (one per frame) to push into the door |
| `echo_statue.png` | 16x32 | 3 | a Muffle statue that says a word back: still, speaking (rings), quiet |
| `letter_tile.png` | 16x16 | 2 | a loose letter tile for "spell the lock": plain, placed (the game writes the letter) |
| `plate.png` | 16x16 | 2 | a pressure plate: up, down |
| `crate.png` | 16x16 | 1 | a pushable crate (darker than the village crate so it reads as movable) |
| `chain_lantern.png` | 16x32 | 3 | a lantern on a post for the lantern chain: dark, lighting, lit (lit uses lamp_glow too) |
| `sluice_wheel.png` | 32x32 | 4 | a wheel that works a tide gate: 4 turning frames |
| `tide_gate.png` | 16x32 | 3 | a wooden sluice gate: shut, half, open |
| `side_exit.png` | 16x16 | 1 | the rope or stair back up out of a side cave |

Order: Lantern bay first (the queue's step 3), then the areas in the order above, with the shared pieces the first
area to need them asks for (the chests and the doors before the Ember springs).

## Added 2026-12-11: the secrets' markers (advsecrets.js, drawn by advsecrets-draw.js)

The chain puzzles light markers one by one; the lit look is the prop's second picture (looks first, then frames, as
every battle prop). Already in this brief as props, each needs that **lit** look too: `beacon_cairn` (a fire on top),
`tower_bell` (swinging, a ring of sound), `singing_crystal` (glowing, its 3 frames as a hum), `standing_stone` (a
faint teal glow in its carved lines). New, in web/game-art/battle/terrain/:

| File | Size | Looks | Ground point | What it is |
|---|---|---|---|---|
| `prop_wheel.png` | 16x32 | 2 (still, turned) | bottom centre | Sunken dungeon: a small sluice wheel on a post; turned, water runs out under it |
| `prop_flag.png` | 16x32 | 2 (lying, standing) | bottom centre | Old fort map room: a numbered pennant on a pin; touched in order it stands up |
| `prop_arrow.png` | 16x16 | 2 (chalk, glowing chalk) | bottom centre | Echo mines: a miner's chalk arrow on the floor; followed in order it glows |

The order of an ordered chain is shown under each marker as small pips (drawn in code), so the art needs no numbers.
Found places and guarded places need no new art: a faint glint shows where they are until they open (in code), and
what they hold is the engine's satchel.
