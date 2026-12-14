# Adventure art queue (kept by the asset chat)

Every new piece of Tamkeen art is drawn by the asset chat, "Art style guide from the original ground tiles"
(the owner, 2026-12-10), to **game/ART-STYLE.md**, by hand in Aseprite. This page shows where each team's briefs
are. The asset chat updates it as pieces land; teams read it, and do not edit it.

**Order (the main chat, 2026-12-11):**
1. Anything blocking Willow falls (phase 1).
2. The Waystone, satchel, big chest and item icons.
3. Lantern bay shore: its foes and ground.
4. Then the other areas in run order: Ember springs, Stormwatch tarn, Crystal grotto, Mistmere, the Archive, then
   the tier 4 places and the hidden ones.

Within a step, briefs are taken in the order they arrive. Status words: **waiting** (brief in, not started),
**drawing**, **done** (committed; the hash is given), **needs brief** (named in the plan, no brief yet).

## How to send a brief

Message the asset chat (SendMessage, "Art style guide from the original ground tiles") with, for each piece:
- the file path the code loads and the frame size and frame count (frames square, side by side in one row);
- what it is and what it must suggest (lore in a line or two; ADVENTURE-PLAN.md sections are fine to point at);
- anything the code needs: the ground point, the frame order, which frames loop.

Rules every brief must keep (the asset chat says so if one doesn't):
- **Resurrect 64 only**, 1 px `#2e222f` outline outside only, light from the top left, organic shapes, no doubles,
  no tube arms with ball hands (ART-STYLE.md). Ground tiles and ground effects have no outline.
- Move icons and the main game's item icons (`web/game-art/icon/`) keep their own item-art palette (owner's pick A).
- Foes never look like the player's creatures (no big friendly eyes); fog-muddled locals have violet eyes
  (`#a884f3` over `#45293f`) and a wisp of fog on their backs.
- New ground and props must match the original grass, dirt and water tiles (the owner, 2026-11-28).
- Everything must read at 1x on a 412 px-wide phone screen.
- No foe-story text in the game (decision 17 C): props carry the story.

## 1. Willow falls (phase 1)

| Piece | Team | Status |
|---|---|---|
| 5 foes (inkling, lily leaper, page wisp, puffcap, thornhog): idle, move, warn, attack, hurt, leave | engine lead | done |
| Waystone, 7 frames | engine lead | done |
| Satchel, 4 frames | engine lead | done |
| Loose letters, 6 shapes | engine lead | done |
| Energy shield: loop, rise, pop, ripple | engine lead | done |
| 16 Common item icons, 16 px + 32 px | engine lead | done |
| Ground: moss grass, roots, river stones, falls pool, currents E and S | engine lead | done (f8bdd7e14, 6baff004b) |
| Props, decals, the great falls (closed and open), the water wheel | engine lead | done (to 647b39837) |
| Air and ground effects: spray, fireflies, rainbow, ink puddle, bramble, moss tuft, paper dart | engine lead | done (b9454c1f4) |
| Page wisp move strip (the game uses idle in flight) | engine lead | not needed unless asked |
| Anything else phase 1 still draws as a stand-in shape | engine lead | ask the asset chat |

## 2. Waystone, chests and items

| Piece | Team | Status |
|---|---|---|
| Waystone beam, big chest, sealed vault, Muffle cart, cloaked chest (areas brief, shared pieces; 49d8d2b4c) | adv-areas | done (11a6f439d) |
| Shrines and places: word shrine, brazier, Muffle forge, scrap pile, cauldron, fog altar, camp fire, portal (areas brief, shared pieces) | adv-areas | done (8fd3721a1) |
| Doors: door_arch (8 frames), door_fog (6), door_sealed (6), door_plate (helper chat) | adv-areas | done (e84c41910) |
| Puzzle props: word stone, meaning tile, glyph door, glyph tile, echo statue, letter tile, plate, crate, chain lantern, sluice wheel, tide gate, side exit | adv-areas | done (c4600082e) |
| Brief: game/adventure-items-art-brief.md (7ecb74397), 93 pictures, in the items team's order: | | |
| Tier frames, 8 × (20 px + 40 px) | adv-items | done (eeb963d81) |
| 11 Uncommon items, 16 px + 32 px (Steady hands removed by the owner, c6a147c51) | adv-items | done (4906f47de) |
| 8 Legendary items, 16 px + 32 px | adv-items | done (907895b14) |
| 6 Guardian items, 16 px + 32 px | adv-items | done (637ffb4ab) |
| 6 relics, 16 px + 32 px | adv-items | done (de5609ac6) |
| 6 Fog-touched items | adv-items | done (dd397db68) |
| 5 Echo items | adv-items | done (2e68d41c2) |
| HUD: letter counter, fog clock (7 frames), Item book button | adv-items | done (3a127646a) |

## 3. Lantern bay shore

| Piece | Team | Status |
|---|---|---|
| Foes brief: game/adventure-foes-art-brief.md (55c8cd22f), section 1; 22 frames each (idle 4, move 4, warn 3, attack 4, hurt 2, leave 5) | | |
| lampshell (32) | adv-foes | done (see git log) |
| tide_jelly (32) | adv-foes | done (see git log) |
| fog_gull (32) | adv-foes | done (see git log) |
| jar_keeper (48) | adv-foes | done (see git log) |
| hush_moth (32) | adv-foes | done (see git log) |
| Makings: wax_seal (48) + wax_seal_small + wax_drip | adv-foes | done (see git log) |
| Tide leviathan (96 px): idle 4, attack 6, hit 2, faint 6 (brief section 9) | adv-foes | done (see git log) |
| Ground tiles, props, landmark, hazard (the tide line), effects (areas brief section 1) | adv-areas | ground done (wet_sand, shingle, rock_pool, kelp_bed; see git log); landmark done (2e5de5fd4); props done (3d969a812); decals done (3004f21bb); effects done (b480c6fc7: gull_shadow, lamp_glow, tide_foam); secret pieces done (d6ebb2a5b: beacon_cairn, little_gull, sunken_stair, dug_mound). Shore all done |

## 4. The other areas, in run order

| Area | Foes (adv-foes) | Ground, props, landmark, hazard, effects (adv-areas) |
|---|---|---|
| Ember springs | done (f81decae4, helper chat): cinder_newt, ember_tick, vent_toad (brief 2) | done (helper chat: 3e2ca685e, 9e08accdf, 672ef8321; wired in by the areas chat, b71e6f33c) |
| Stormwatch tarn | waiting: static_sprite, storm_ram, tower_rook (brief 3) | waiting (areas brief 3) |
| Crystal grotto | waiting: geode_beetle, glow_bat, crystal_lurker, quill_knight, Geode warden 96 px (briefs 4, 9) | waiting (areas brief 4) |
| Mistmere | waiting: lure_wisp, bog_maw, moon_moth (brief 5) | waiting (areas brief 5) |
| The Archive | waiting: index_mites, shelf_golem, collector_jar, fx/jar_smash; the Word Collector 128 px, owner to see his look first (briefs 7, 10) | waiting (areas brief 9) |
| Sunken dungeon, Old fort, Echo mines | waiting: empty_helm, grate_rats, gargoyle; banner_bearer, banner, crossbow_scarecrow, shield_guard; echo_bat, cave_grub, ore_slinger (brief 6) | waiting (areas brief 6-8) |
| Quiet Market, Lost Steps | n/a | waiting (areas brief 10-11) |

Engine lead's briefs (2026-12-12, notes folder art-brief-breaks-and-village-gate.md):
- Break strips, battle/terrain/break_stone|wood|plant|crystal.png, 48 px × 6: done (804c4d53f, helper chat).
- Village wall, gate (closed + 4 opening), posts and sign: done (19c1cdc56: web/game-art/village/village_wall|gate|post|sign.png). A wooden-fence gate for the trail is still "maybe later".

Crystal break strip: brightened (owner Decision 7, 2026-12-12): done (159a0278e, helper chat).

Elite crowns (6 × 24 px × 4 frames, foes brief section 8): waiting, drawn when the fog first reaches "Fog".

Shared pieces (areas brief, last section): shrines and places, the doors and the puzzle props come before Ember springs, with the chests.
Other shared pieces that come with the area that first needs them: shrines and places,
doors, secrets and puzzle props, the Collector's skins, the effects strips (ADVENTURE-PLAN.md section 9).
Story art from lore-words only if a story moment needs a picture.

Waystone platform (the owner, 2026-12-13): options A/B/C drawn as plans (waystone_base.py), waiting on his pick
(decision-pictures/waystone-platform.png). Letter capsule (items team): done (a0ae8cb80).
The Word Collector's look: waiting on the owner (decision-pictures/adv-word-collector-look.png).

Lantern Cove livelier ideas A to M (owner Decision 5, 2026-12-12): brief received (notes folder cove-life-art-brief.md), drawing in this chat in the order A, E, F, H, then C, G, I, K, L: waterwheel, laundry, gull, fisher pose, Muffle with a basket, child Muffle, fish stall, hen, cat, lantern string, bell post. Done: A waterwheel (94ddc1c10), E gull (d16741d9f), F shore fisher (acc754397), H basket Muffle + child1 + child2 (395b3dd1c), C laundry 3 frames (e3e7af91f; cove chat wires the sway), G fish stall (504913591), I hen + cat (d7462f169), K lantern string (f45914007), L bell post (bc779950a). All drawn and wired in behind cove_life by the cove chat (95fec05af, 61f47d2c6, 5067ef19f).

## Done log

| Date | Piece | Commit |
|---|---|---|
| 2026-12-11 | Riptide move icon: whirlpool (owner's pick C) | 917ae4976 |
| 2026-12-11 | Riptide move icon: small inner curl (owner approved) | 388e1f1d6 |
| 2026-12-11 | Willow falls air and ground effects (9 strips) | b9454c1f4 |
| 2026-12-11 | Adventure tier frames, 8 × 2 sizes | eeb963d81 |
| 2026-12-12 | Lantern bay shore props (8 props, 11 looks) | 3d969a812 |
| 2026-12-12 | Lantern bay shore decals (sea glass, broken lantern, sand mound) | 3004f21bb |
| 2026-12-12 | Lantern bay shore effects (gull shadow, lamp glow, tide foam) | b480c6fc7 |
| 2026-12-12 | Lantern bay shore secret pieces (beacon cairn, Little Gull wreck, sunken stair, dug mound) | d6ebb2a5b |
| 2026-12-12 | Battle break strips: stone, wood, plant, crystal (helper chat) | 804c4d53f |
| 2026-12-12 | Village wall tiles (8), gate (5 frames), gate posts (plain, lantern), signpost | 19c1cdc56 |
| 2026-12-12 | Shared chests: big chest, sealed vault, Muffle cart, cloaked chest; waystone beam effect | 11a6f439d |
| 2026-12-12 | Shared shrines and places (8): word shrine, brazier, Muffle forge, scrap pile, cauldron, fog altar, camp fire, portal | 8fd3721a1 |
| 2026-12-12 | Ember springs foes: cinder_newt, ember_tick, vent_toad (helper chat) | f81decae4 |
| 2026-12-12 | Doors: arch, fog, sealed, plate (helper chat) | e84c41910 |
| 2026-12-12 | Puzzle props (12): word stone, meaning tile, glyph door, glyph tile, echo statue, letter tile, plate, crate, chain lantern, sluice wheel, tide gate, side exit | c4600082e |
| 2026-12-12 | Crystal break strip brightened, frames 3-6 (helper chat) | 159a0278e |
| 2026-12-12 | Lantern Cove A: waterwheel (4 frames), long house without its wheel | 94ddc1c10 |
| 2026-12-12 | Lantern Cove E: gull (fly up, fly down, sit, call) | d16741d9f |
| 2026-12-12 | Lantern Cove F: shore fisher (17 frames, fisher.png layout; fishing in frames 9-12) | acc754397 |
| 2026-12-12 | Lantern Cove H: Muffle with a basket, two child Muffles (17 frames each) | 395b3dd1c |
| 2026-12-12 | Lantern Cove C: laundry, 3 frames (still, a breath, a gust) | e3e7af91f |
| 2026-12-12 | Lantern Cove G: fish stall (day, lit) | 504913591 |
| 2026-12-12 | Lantern Cove I: hen (peck, walk) and cat (sleep, stretch) | d7462f169 |
| 2026-12-12 | Lantern Cove K: lantern string between the lamp posts (day, lit) | f45914007 |
| 2026-12-12 | Lantern Cove L: bell post (still, swung left, swung right) | bc779950a |
