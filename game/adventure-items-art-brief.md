# Adventure mode: items art brief (for the asset chat)

From the Adventure **items** session (2026-12-11). One brief for every item picture Adventure still needs: the item
icons not yet drawn, the relics, the tier frames, and two small HUD icons. The 16 Common icons are already drawn
(commits 4cd30024b and 356fe477a): **keep their look**, these must sit beside them as one set.

Everything in Aseprite on **Resurrect 64** only, to **game/ART-STYLE.md** (light from the top left, 1 px `#2e222f`
outline outside only, organic shapes, no doubles). Sources in `game/art-src/adventure/items/` (one .aseprite per PNG,
same name). One frame each unless it says otherwise. Commit with explicit paths, LF, and tell the items session
(the commit hash): the code already loads every path below and draws a plain stand-in until the picture exists.

Each item gets **two pictures**:
- `web/game-art/adventure/items/<id>.png`: **16 × 16**, 1 frame. The HUD strip, and the item lying on the ground.
  Must read at 1x on a 360 px phone.
- `web/game-art/adventure/items/<id>_big.png`: **32 × 32**, 1 frame. The item card (on pickup and in the Item book).
  The same object, with more detail, not a different drawing.

No tier colour inside the icon itself: the tier frame (below) carries the tier, so an item never needs redrawing if it
changes tier. Lore lines are from `game/WORLD-BIBLE.md` section 5 (they are the "what it is" to draw).

## 1. Uncommon (12): `items/<id>.png` + `items/<id>_big.png`
| id | name | what it does | picture (and its lore) |
|---|---|---|---|
| `echo_bell` | Echo bell | held moves ring again 0.5 s later | a small iron miner's bell with a faint second outline beside it. "The Echo mines' bell. It answers a moment late." |
| `thorn_vest` | Thorn vest | damage taken goes back to the foe | a little vest grown from bramble, thorns pointing out |
| `second_wind` | Second wind | after a faint, the next creature comes in shielded | a Wayfarer's wooden whistle with a puff of air curling out |
| `glyph_chalk` | Glyph chalk | right battle answers draw glyphs toward a free held move | a stub of chalk with one glowing Muffle glyph drawn beside it (glyph in teal `#30e1b9`) |
| `wanderers_lantern` | Wanderer's lantern | a hint card at each fight's start | a small travel lantern on a hook, warm gold light |
| `fog_lantern` | Fog lantern | satchels show what's inside | a lantern with crystal glass (cyan `#8fd3ff`), a wisp of violet fog pushed back from it |
| `heralds_horn` | Herald's horn | a burst of speed and attack after a win | Bo's curled brass horn with a little ribbon |
| `steady_hands` | Steady hands | aim moments last longer | a pair of carving gloves, one finger pointing |
| `spring_water` | Spring water | healing ground heals double | a gourd of water, a teal drop at the stopper |
| `wayfarers_pack` | Wayfarer's pack | a satchel sometimes holds two | a patched travel pack, stuffed full, a strap undone |
| `bargain_ribbon` | Bargain ribbon | everything costs fewer letters | a ribbon tied in a bow round a loose letter (the letter glyph violet as in `letters.png`) |
| `static_coil` | Static coil | hits jump to a second foe | a metal spring with a small yellow spark jumping off it |

## 2. Legendary (8)
| id | name | what it does | picture |
|---|---|---|---|
| `phoenix_plume` | Phoenix plume | a creature that would faint stays up | one long fiery feather, red to gold |
| `storm_crown` | Storm crown | every 4th hit calls lightning | a small iron crown with a lightning rod point, a bolt over it |
| `leviathan_scale` | Leviathan scale | much more health; small hits do nothing | one big teal-blue scale, warm shine |
| `scholars_quill` | Scholar's quill | every real card answered powers all stats | a long quill pen, ink-dark nib, a tiny teal glow at the tip ("It prefers you") |
| `twin_shadow` | Twin shadow | each move fires a shadow copy | a small dark wisp shape with a second, paler copy offset behind it |
| `ember_heart` | Ember heart | burns tick twice as fast | a glowing coal shaped like a heart, cracks of orange |
| `seed_of_ages` | Seed of ages | heals in fights | a willow seed with one tiny green sprout |
| `moon_halo` | Moon halo | time slows when low on health | a thin ring of moon-white lily petals |

## 3. Guardian (6): one per area guardian
| id | name | guardian | picture |
|---|---|---|---|
| `silat_thorn` | Si'lat thorn | the Si'lat | a long dark thorn with a curl of bramble |
| `ifrit_cinder` | Ifrit cinder | the Ifrit | a crumb of flame on a dark stone |
| `marid_stopper` | Marid stopper | the Marid | a glass bottle stopper with a swirl of storm inside |
| `half_shadow` | Half shadow | the Nasnas | half of a shadowy shape, cut straight down the middle |
| `leviathan_wake` | Leviathan wake | the Tide leviathan | a curling wave crest |
| `geode_core` | Geode core | the Geode warden | a cracked geode with a violet-pink crystal heart |

## 4. Fog-touched (6): strong, with a price
Draw these a little **wrong**: a faint violet fog (`#905ea9`, `#a884f3`) clinging to each, never the app's plum.
| id | name | gift / price | picture |
|---|---|---|---|
| `collectors_jar` | Collector's jar | +50% attack / 3 s battle questions | an empty glass jar, lid ajar, fog curling inside. "Empty. It wants to be full." |
| `hollow_bell` | Hollow bell | healing × 2 / ground never heals | a bell with a hole where its clapper should be |
| `glass_lantern` | Glass lantern | double damage / half health | a very thin glass lantern, bright, with one hairline crack |
| `whispering_map` | Whispering map | the whole map shows / chests cost more | an old map with violet writing that drifts off its edge |
| `hush_stone` | Hush stone | foes lose their signature attack, you your fourth move | a smooth grey egg-stone with dust-moth wing marks |
| `unwritten_page` | Unwritten page | attack grows per foe beaten / the fog clock runs faster | a blank page with fog seeping from its edge |

## 5. Echo (5): an item remembered wrongly by the Collector's jars
Each is its **partner Common redrawn** (same object, same pose) in the Echo colours: deep magenta `#831c5d`,
`#c32454`, a pink glint `#f68181`, with a faint doubled outline glow on one side (as if echoing). So a player sees at
once which item it replaced.
| id | name | replaces |
|---|---|---|
| `echo_pebble` | Echo of the pebble | `pebble_charm` |
| `echo_feather` | Echo of the feather | `lucky_feather` |
| `echo_kettle` | Echo of the kettle | `kettle` |
| `echo_scarf` | Echo of the scarf | `muffle_scarf` |
| `echo_tinder` | Echo of the tinder | `tinder_pouch` |

## 6. Relics (6): the one-button equipment (decision 10)
Same two sizes, under `web/game-art/adventure/relics/<id>.png` (16 × 16, the button) and `relics/<id>_big.png`
(32 × 32, its card). A relic is an *object you use*, so draw them a touch chunkier than items.
| id | name | what it does | picture |
|---|---|---|---|
| `brazier_flask` | Brazier flask | heal 30% | a round flask with a warm orange glow inside |
| `storm_bottle` | Storm bottle | lightning on the nearest foe | a corked bottle with a tiny thundercloud and bolt inside |
| `fog_bell` | Fog bell | the whole map shows for 20 s | a handbell with fog parting around it |
| `muffle_whistle` | Muffle whistle | a Muffle drops a hint card | a little reed whistle with a Muffle-ear tassel |
| `hourglass` | Hourglass | the fog clock slows for 20 s | a wooden hourglass, violet fog for sand |
| `rope` | Rope | walk out of a bad fight | a coiled rope with a knot |

## 7. Tier frames: `web/game-art/adventure/ui/tier_<tier>.png`
A square frame drawn **behind** an item icon on the item card and in the Item book, so the tier reads at a glance.
Two sizes each: `ui/tier_<tier>.png` **20 × 20** (round a 16 px icon, 2 px border) and `ui/tier_<tier>_big.png`
**40 × 40** (round a 32 px icon, 4 px border). Inside is transparent. A rounded (squircle-ish) corner, one light
edge top-left, darker bottom-right.
| tier | colours | extra |
|---|---|---|
| `common` | `#c7dcd0` over `#625565` | plain |
| `uncommon` | `#1ebc73` over `#165a4c` | plain |
| `legendary` | `#f9c22b` over `#9e4539` | a small corner gleam |
| `guardian` | `#d5e04b` over `#676633` | a small notch at the top (a guardian's crown) |
| `fog` | `#a884f3` over `#905ea9` | wisps leaking from one corner |
| `echo` | `#c32454` over `#831c5d` | a faint second edge offset by 1 px (echo) |
| `relic` | `#30e1b9` over `#0b5e65` | a small ring at the top, like a hanging tag |
| `unknown` | `#3e3546` over `#2e222f` | for items not found yet in the Item book: dark, a little "?" mark in the middle in `#625565` |

## 8. Two HUD icons
| path | size | frames | picture |
|---|---|---|---|
| `web/game-art/adventure/ui/letter.png` | 12 × 12 | 1 | the loose-letter counter: one Muffle glyph glowing violet (`#a884f3`, `#eaaded` glint), as in `letters.png` |
| `web/game-art/adventure/ui/fog_clock.png` | 12 × 12 | 7 | the fog clock beside the label "Mist … The Forgetting": a small round clock face filled with violet fog, **one frame per fog step** (frame 0 Mist: a thin wisp at the bottom; frame 6 The Forgetting: full, dark, the hand gone) |
| `web/game-art/adventure/ui/book.png` | 16 × 16 | 1 | the Item book button: a small bound book with a ribbon marker and a glint on its cover |

## Count
31 items × 2 + 6 relics × 2 + 8 tier frames × 2 + 3 HUD icons = **93 pictures**.
