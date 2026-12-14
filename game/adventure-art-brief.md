# Adventure mode: Willow falls art brief (for the asset chat)

The owner, 2026-12-10: "Ensure that all of our new assets are going to get made in our asset making chat, so that
way it maintains our style that we set." This is the full list of art Adventure needs for its first area, Willow
falls. Everything is drawn in Aseprite on **Resurrect 64**, to **game/ART-STYLE.md** (matching the original grass,
dirt and water tiles: light from the top left, 1 px #2e222f outline outside only, organic shapes, no doubles, no
tube arms with ball hands). The lore and the design are in **game/ADVENTURE-PLAN.md** (sections 4.2, 6.5, 6.6, 7, 8).

Owner's rules that shape the art:
- **No foe-story text anywhere** (decision 17 C). The places themselves tell each foe's story: its nests, its
  trails, and what changes in the area when it is beaten. So the props below carry the story.
- Foes must **never look like the player's creatures**: no big friendly eyes, their own silhouettes, one sharp
  readable shape each. "Detailed, cool, a splash of cute"; eerie rather than scary for the locals, stranger for the
  Collector's makings.
- Fog-muddled locals have **fog-glazed violet eyes** (#a884f3 over #45293f) and a wisp of fog on their backs.
- Most players are on phones: every piece must read at 1x on a 412 px-wide screen, where the whole arena shows.

**Where it goes.** Sources: `game/art-src/adventure/` (one .aseprite per PNG, same name). Exports:
`web/game-art/adventure/` for Adventure's own pieces; area ground and props go in `web/game-art/battle/terrain/`
(the arena's format, its README.md). Frames are **square and side by side** in one row (the code counts frames as
width ÷ height). Commit with explicit paths, LF line endings, and tell the Adventure session the commit: it plugs
everything in. Until a picture exists the game draws a plain stand-in shape, so nothing is blocked.

**Already drawn (please review).** Before the owner's rule above, the Adventure session drew the five foes' idle and
move strips (commits e455be014, 1b27367df; sources and pixel plans in `game/art-src/adventure/`, pictures in the main
chat's notes, `adventure-mode/willow-foes-*.png`). Keep them, retouch them or redraw them so the set has one hand:
your call. The Page wisp has no move.png (in flight the game uses idle).

---

## Part 1: what the code already loads (do these first)

### 1.1 Foes: `web/game-art/adventure/foes/<kind>/<anim>.png`
32 × 32 frames, **facing left** (the game flips them to face right). The feet sit on row 30: the game draws the
frame with its bottom 2 px below the foe's ground point. Fliers are lifted 10 px by the game and bob; draw them
centred, with no shadow (the game draws shadows).

| anim | frames | how the game plays it |
|---|---|---|
| `idle.png` | 2-4 | loops, 150 ms a frame |
| `move.png` | 2-4 | loops, 150 ms a frame (missing: idle is used) |
| `warn.png` | 3 | played once across the warning (0.6-1.4 s); the warning's shape on the ground is drawn by the game |
| `attack.png` | 3-4 | played once as the attack lands |
| `hurt.png` | 2 | a flinch when hit |
| `leave.png` | 5 | beaten: a **local** shakes off the fog (the violet leaves its eyes, a wisp lifts off its back) and turns to go home; a **making** comes apart into loose letters |

Missing anims fall back to idle, so warn, attack, hurt and leave can come after idle and move.

**The Collector's makings** (in every area; made from stolen letters: ink, paper, wax, glass):
- **`inkling`**: a blot of ink on four thin legs, the first thing the Collector made, from the ink he writes his lists
  in. Glossy, dark violet ink (#45293f / #6b3e75 / #905ea9 / #a884f3, navy #323353 in the shadow), small pale eyes.
  - *Blot Hop*: crouches 0.6 s (**warn**: squashes flat, legs splay), hops onto you (**attack**: stretched mid-hop,
    then a splat), leaving an ink puddle.
  - *Ink Nip*: a quick bite in front of it.
  - **leave**: bursts into loose letters.
- **`page_wisp`**: a page torn from a Muffle storybook, folded into a bird by the fog. Faded letters on its wings
  (cool paper: #c7dcd0 / #9babb2 / #7f708a / #625565), a fog-violet eye. Flies.
  - *Paper Cuts*: **warn**: its edges glow for 1.2 s while it aims; **attack**: three paper darts in a narrow fan.
  - **leave**: the page unfolds and floats down, blank.

**Willow falls' locals** ("the garden nobody tends": the falls were the Muffles' garden. Hedgehogs kept the roots,
mushrooms kept the moss, frogs sang the falls' name at dusk. The fog stopped the song, and the garden grows wild):
- **`thornhog`**: a hedgehog that kept the willows' roots clear; muddled, it curls and rolls, growing brambles as it
  goes. Olive quills with a bramble stem through them (thorns, a leaf, blackberries).
  - *Thorn Roll*: **warn**: scrapes, lowers its head, curls 1.2 s; **attack**: a rolling thorn ball (make the
    attack strip a rolling ball, 4 frames, so the roll reads); dizzy if it hits a tree.
  - *Bramble Jab*: thorns jab in front.
  - **leave**: it uncurls and trundles off.
- **`puffcap`**: a walking mushroom that grew where the falls' spray lands, which kept the moss soft for
  travellers. A teal cap with cream spots, gills, a stem body, rooty feet.
  - *Moss Ring*: **warn**: plants its feet and roots dig in (1.4 s); **attack**: it glows as the ring grows.
  - *Spore Puff*: a puff from the cap.
  - **leave**: the violet clears, it gives a little bow and waddles off.
- **`lily_leaper`**: a frog that sang the falls' name every dusk; with the name gone it only croaks and jumps.
  Wears a lily pad with a pink flower like a hat.
  - *Lily Leap*: **warn**: throat puffs (a croak), crouch 0.8 s; **attack**: the leap.
  - *Tongue Flick*: a short tongue line.
  - **leave**: one clear sung note (the throat glows), then it hops away.

The guardian, **the Si'lat**, reuses the raid boss art: nothing new.

### 1.2 Things: `web/game-art/adventure/things/`
- **`waystone.png`**: 48 × 48 frames, **7 frames**. Frame 0 dormant; frames 1-5 one more rune lit for each real card
  answered (5 cards wake it); frame 6 awake. Base on the ground at row 45 (drawn with its bottom 3 px below the
  ground point).
  - Lore: a Muffle standing stone, grey and moss-hemmed, carved with five Muffle glyphs top to bottom. The fog
    has dulled it to a dead grey.
  - Each answered card lights a glyph in the Remembered teal (#0eaf9b / #30e1b9 / #8ff8e2).
  - Awake: every glyph lit and the stone faintly glowing. Waking it calls the area's guardian; beating the guardian
    opens the way on. The light beam above it is drawn by the game; optionally add a `waystone_beam.png` (16 px
    wide, 4 frames).
- **`satchel.png`**: 24 × 24 frames, **4 frames**: closed, opening, opening, open (the game shows the first and the
  last now; it will play the middle two when it opens).
  - Lore: a Muffle traveller's satchel that the fog sealed shut. Closed, its clasp is held by a wisp of violet
    fog. Open, the flap is back and a glint shows inside. It costs loose letters ("the letters pay the lock") plus
    one real card ("the word you answer turns the key").

### 1.3 Loose letters: `web/game-art/adventure/letters.png`
12 × 12 frames, **6 frames**: six different letter shapes, one a frame (the game picks one per drop and bobs it).
They are letters of the alphabet that the Forgetting shook loose from words: small Muffle glyphs glowing violet
(#a884f3 with a #eaaded glint), a dark outline, readable as "a letter" not as a coin. Later, optional:
`letters_glow.png` (each shape × 4 glint frames), and a 12 × 12 counter icon for the HUD
(`adventure/ui/letter.png`).

### 1.4 The energy shield: `web/game-art/adventure/shield.png`
48 × 48 frames, **6-frame loop**, centred on the creature (the game draws it at the creature's middle).
- Lore: the owner asked that "players creatures [are] invincible while answering flashcards ... represented visually
  by a energy shield". It's a shimmering bubble in the Remembered teal (#0eaf9b, #30e1b9, #8ff8e2), with the Muffles'
  glyphs circling slowly in its rim.
- Mostly rim: the middle is clear (only a faint tint and a shine at the top left), so the creature stays visible.
- Also: `shield_rise.png` (3 frames), `shield_pop.png` (3 frames: the 1 s pop as the cards close),
  `shield_ripple.png` (3 frames: a hit bouncing off). The game will play them once they exist. Reduce motion shows
  loop frame 0 only.

### 1.5 Item icons: `web/game-art/adventure/items/<id>.png`
16 × 16 for the HUD strip and the item dropped on the ground, plus `items/<id>_big.png` 32 × 32 for the item card.
Common tier (its colours: `web/js/game/loot.js` TIERS). The 16 items, with what each must suggest:

| id | name | what it does | picture |
|---|---|---|---|
| `pebble_charm` | Pebble charm | +6% attack | a smooth river pebble on a cord |
| `thick_hide` | Thick hide | +8% health | a folded patch of tough hide, stitched |
| `quick_sandals` | Quick sandals | +7% walking speed | woven sandals with a little wing of grass |
| `lucky_feather` | Lucky feather | a chance to dodge | a single bright feather |
| `whetstone` | Whetstone | held (heavy) moves fill faster | a grey whetstone with a spark |
| `cooling_leaf` | Cooling leaf | moves ready again sooner | a broad leaf with a cool dewdrop |
| `tinder_pouch` | Tinder pouch | hits may set foes burning | a small pouch with an ember peeking out |
| `tide_shell` | Tide shell | a creature stepping in gets a shield | a spiral shell with a teal shimmer |
| `moth_jar` | Moth jar | picking up letters heals | a little jar with a pale moth inside |
| `root_boots` | Root boots | standing still: +defence | boots with roots growing from the soles |
| `ink_drop` | Ink drop | foes you hit take more | a single drop of the Collector's ink |
| `trail_map` | Trail map | the map shows satchels and the Waystone | a rolled map with a dotted trail |
| `kettle` | Kettle | heal after each foe beaten | a small travel kettle, steaming |
| `bright_button` | Bright button | beaten foes sometimes drop an item | a shiny brass button |

(The Muffle scarf, its Echo and the Hint pouch, later the Capsule pouch, were taken out of the game by the owner on
2026-12-13; their pictures went with them. The Bright button is an Uncommon now.)

---

## Part 2: the area itself (Willow falls: "green, wet, loud")

Colours: green, teal, white spray (Resurrect 64 ramps). The arena today uses the battle map's Forest theme. The
Adventure session will add a Willow falls theme that uses the pieces below, so this part can arrive in any order.
Ground goes in `web/game-art/battle/terrain/` in the dual-grid format of that folder's README.md
(`<id>.png` 64 × 64 edges + `<id>_fill.png` 16 px fill tiles), made with the same recipes as the original grass,
dirt and water so they match. Props are `prop_<id>.png` and decals `decal_<id>.png` there too, sized as the existing
ones.

### 2.1 Ground (4-6 tiles)
- `moss_grass`: soft, damp, darker grass with moss.
- `roots`: willow roots knotted over the ground; walkable.
- `river_stones`: rounded wet stones in shallow water; walkable.
- `falls_pool`: the white-flecked pool at the foot of the falls; animated (4 frames: foam turning).
- `current`: shallow river water that flows. Animated (4 frames) with flow lines so you can see which way it pushes.
  It needs an east-flowing and a south-flowing version (`current_e`, `current_s`), because pixel art can't be
  rotated. The hazard: river tiles push you downstream.

### 2.2 Props and decals (8-12; each tells a foe's story without words)
| id | size | frames | what it shows (and whose story) |
|---|---|---|---|
| `prop_tree_willow` | (exists) | | reuse the willow |
| `prop_reeds` | 16 × 32 | 2 variants, optional 3-frame sway | reeds by the water |
| `prop_bramble_hedge` | 32 × 16 | 3 variants | **Thornhog**: its old trails, overgrown into hedges |
| `prop_bramble_tunnel` | 48 × 32 | 1 + a "cleared" frame | **Thornhog**: a bramble arch hiding a secret path; cleared when the thornhogs are beaten (their brambles wither) |
| `decal_fairy_ring` | 48 × 32 | 2 (plain, glowing teal) | **Puffcap**: a ring of moss and tiny mushrooms in the grass; the teal frame is the ring that heals you after its puffcap is beaten |
| `decal_mushroom_cluster` | 16 × 16 | 4 variants | **Puffcap**: little mushrooms where the spray lands |
| `decal_lily_pads` | 16 × 16 | 4 variants | **Lily leaper**: lily pads on the water |
| `prop_lily_pad_big` | 24 × 16 | 3 (still, tipped left, tipped right) | **Lily leaper**: its stepping stones across the river; they tip as it lands, and after it's beaten they stay put so you can cross |
| `prop_footbridge` | 48 × 16 (+ a north-south 16 × 48) | 1 + a rocking frame | **Lily leaper**: plank footbridges the Muffles built where the frogs gathered; they rock when it lands |
| `decal_ink_trail` | 16 × 16 | 4 variants + an end blot | **Inkling**: dark drips across the area leading to a satchel at the end of each long trail (the Collector's caches) |
| `prop_paper_nest` | 24 × 24 | 3 (still, shaking, fallen) | **Page wisp**: a rustling bundle of folded pages in a tree's branches; shaken down it drops letters |
| `decal_pinned_page` | 8 × 8 | 3 variants | **Page wisp**: pages its darts pinned to tree trunks |
| `prop_water_wheel` | 48 × 48 | 4-frame turn | the Muffles' old wheel on the river, still turning |
| `prop_log_bridge` | 64 × 16 | 1 | a fallen log across the river |

### 2.3 The landmark: the great falls
`prop_great_falls`: about 96 × 128, a mossy cliff with the white falls pouring into `falls_pool`, 4 animated
frames of falling water. Behind the water is a **cave** (a secret, section 7.1 of the plan): give a second picture
with the water curtain parted and the cave mouth showing (`prop_great_falls_open`, same size), shown once it is
found.

### 2.4 In the air: `web/game-art/adventure/fx/`
- `spray.png`: 32 × 32, 6 frames of drifting white spray near the falls.
- `firefly.png`: 4 × 4, 4 frames of a blinking glow, shown at dusk.
- `rainbow.png`: 64 × 32, one soft see-through arc in the spray by day.

### 2.5 The hazard: the current
- `prop_floating_log`: 32 × 16, 2 frames of bobbing; logs float down the river (dodge them).
- The current tiles (2.1) show the flow.

### 2.6 Ground effects the foes leave (now plain shapes in code): `web/game-art/adventure/fx/`
- `ink_puddle.png`: 32 × 32, 4 frames (splash on landing, wet, wet with a violet glint, drying). The Inkling's
  puddle, about 32 × 18 on the ground.
- `bramble.png`: 16 × 16, 4 variants of a bramble piece. The game lays them every 7 px along the thornhog's roll.
  Also `bramble_wither.png` (16 × 16, 3 frames) for when they wither.
- `moss_tuft.png`: 16 × 16, 4 variants (green), plus `moss_tuft_mine.png` (teal). The game rings them round the
  Puffcap's moss ring (radius 46 px). Teal is the ring that heals you after it's beaten.
- `paper_dart.png`: 8 × 8, 2 frames: the Page wisp's dart in flight.

---

## Part 3: later (not for Willow falls' first pass)
The other foes of section 6.5, the other areas (4.2), the chests beyond the satchel, the doors, shrines, the
Collector's skins and the Word Collector himself are all in ADVENTURE-PLAN.md section 9. They come area by area, as
each phase needs them.
