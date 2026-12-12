# Adventure foes: art brief for the asset chat (foes team, 2026-12-11)

For the asset chat, "Art style guide from the original ground tiles". It covers every Adventure foe after Willow
falls' five, area by area in run order, then the elite crowns, the two new guardians and the Word Collector. The lore
for each foe is in **game/ADVENTURE-PLAN.md 6.6**, and the attacks are in **6.5**. Until a picture lands the game draws
a stand-in shape in the foe's colours, so nothing waits on the art.

## Rules for every foe (the same as Willow falls' five, adventure-art-brief.md 1.1)

- **Path:** `web/game-art/adventure/foes/<kind>/<anim>.png`. Sources go in `game/art-src/adventure/foes/<kind>/`.
- **Frames:** square, side by side in one row. Draw them **facing left**; the game flips them to face right.
- **Size:** small 32 px, medium 48 px, big 64 px (given for each foe).
- **Ground point:** the feet sit on the frame's **second row from the bottom** (row 30, 46 or 62). Fliers are drawn
  centred with no shadow, because the game lifts them 10 px and draws the shadow itself.
- **Strips:**

| anim | frames | how the game plays it |
|---|---|---|
| `idle.png` | 4 | loops, 150 ms a frame |
| `move.png` | 4 | loops while it walks (fliers: their flight loop) |
| `warn.png` | 3 | played once across its signature's warning (0.4-3 s, given per foe). The danger shape on the ground is drawn by the game |
| `attack.png` | 4 | played once as the attack lands |
| `hurt.png` | 2 | a flinch |
| `leave.png` | 5 | beaten. **Local:** the violet leaves its eyes, the fog wisp lifts off its back, and it turns for home. **Nameless thing:** it falls still and goes back to being an object. **Making:** it comes apart into loose letters |

- **Palette:** Resurrect 64 only, 1 px `#2e222f` outline outside only, light from the top left, organic shapes, no
  doubles, no tube arms with ball hands (ART-STYLE.md).
- **Never like the player's creatures:** no big friendly eyes; their own silhouette; one sharp readable shape each.
  "Detailed, cool, a splash of cute": eerie for the locals, stranger for the makings.
- **Fog marks:** fog-muddled locals have violet eyes (`#a884f3` over `#45293f`) and a wisp of fog on their backs.
  Nameless things have the violet glaze where an eye or a face would be. Makings are made of ink, paper, wax and
  glass, and have no fog wisp: they *are* the Collector's.
- **Phones:** everything must read at 1x on a 412 px-wide screen.
- **No foe-story text in the game** (decision 17 C), so the drawing carries the story.

---

## 1. Lantern bay shore (tier 1): "the lighthouse that forgot its light"

Colours lean on teal, tan sand and lamp gold. The fog took the word for *light*, so the lighthouse went dark and
everything on the shore lost its way home.

### `lampshell`: 32 px, local
A hermit crab wearing one of the lighthouse's broken lantern glasses as its shell. The glass is a cracked, faceted
lamp housing with a brass rim (copper/gold ramp), dark and empty inside. Copper-orange legs, two claws, violet eyes on
stalks, and a fog wisp from the glass's top vent.
- **idle:** claws click, the eyestalks sway.
- **move:** a sideways scuttle.
- **warn** (1.5 s, Barnacle Lob): it digs in, sinks half into the sand, and the claws come up loaded with barnacle
  balls.
- **attack:** it flings the balls up; the last frame is half buried.
- **hurt:** it pulls into the glass.
- **leave:** the glass flickers and glows warm gold for a moment (the old lamp-light), the violet clears, and it
  scuttles off sideways.
- Its burrow: it hides underground for 1.6 s and pops up elsewhere, so the game skips drawing it then. No extra strip.

### `tide_jelly`: 32 px, local, flier (drifts low over the sand)
A jellyfish that rode the tide in to rest under the lighthouse's beam, and now drifts up the beach looking for it. A
translucent pink-to-teal bell with trailing ribbon tentacles and a faint inner glow. Violet spots for eyes inside the
bell, and a wisp of fog trailing off it like a second tentacle.
- **idle and move:** the bell pulses, the tentacles trail.
- **warn** (1 s, Tide Pulse): it glows brighter and brighter, the bell swelling.
- **attack:** it squeezes and a pulse of water bursts out (the ring itself is drawn by the game).
- **hurt:** it crumples.
- **leave:** the glow turns clean teal and it sinks down and away, as into a rock pool.

### `fog_gull`: 32 px, local, flier
A gull that called the harbour's names from the mooring posts so the boats knew where to land; its calls are gone.
Grey-white with dark wingtips, a yellow bill, a ragged fog wisp from its back, and violet eyes. Sharp and lean, never
cute-round.
- **idle and move:** a gliding wingbeat loop.
- **warn** (1.1 s, Gull Dive): wings fold back and it tilts down (its shadow line on the ground is drawn by the game).
- **attack:** a steep dive, wings swept, bill first.
- **hurt:** feathers ruffle.
- **leave:** it opens its bill in one clear call (a small note shape is fine) and flaps away.

### The Collector's makings that walk from tier 1 (draw with the shore)

#### `jar_keeper`: 48 px, making
A walking glass jar, holding a stolen word as a trapped glow (pale blue-white light swirling inside), carrying it back
to the Archive, slowly. A cork-and-wax lid, a label half torn, and stubby legs of rolled parchment. No face; the glow
inside is its "eye".
- **idle:** the glow swirls.
- **move:** a heavy waddle, with the glass sloshing light.
- **warn** (2 s, Jar-light): the lid rattles, and the glow gathers into a bright point aimed out of the glass. The red
  line tracking you is drawn by the game.
- **attack:** a burst of light out of the jar.
- **hurt:** the glass rings.
- **leave:** the glass cracks and the glow fades out as letters (it must not look like a word set free: only real
  learning wakes words).

#### `hush_moth`: 32 px, making, flier
A moth of grey dust bred on the dust of forgotten things; where it settles, writing fades. Soft grey wings with faded
letter-marks smudged out on them, feathery antennae, and dust always sifting off it.
- **idle and move:** a slow, wobbly wingbeat with dust motes.
- **warn** (2 s, Hush Dust): a ball of dust forms and grows over its head.
- **attack:** it throws the dust ball.
- **hurt:** a puff of dust.
- **leave:** it comes apart into grey dust and loose letters.

#### `wax_seal`: 48 px, making, and its two halves
Red sealing wax with a stamp face, the Collector's seal of ownership walking about to claim things. A thick, glossy red
blob with a stamped emblem for a face (a jar sign pressed in, as on his banners) and a drip or two running down it.
- **idle:** it wobbles.
- **move:** it squelches along.
- **warn** (1 s, Stamp): it rears up tall, its stamp face turning toward you.
- **attack:** it slams the stamp down flat.
- **hurt:** a dent.
- **leave:** it splits down the middle.
- `wax_seal_small` (32 px): the same at half size, a smaller stamp; its leave also splits in two.
- `wax_drip` (32 px frame, drawn small, about 12 px of drip in the middle): a bead of hot wax hopping about. Its leave
  melts into a puddle and letters.

---

## 2. Ember springs (tier 2): "the fires that lost their rhythm"

Colours: ash greys, lava red to gold, and the dark green-teal mineral water. The springs used to keep time: the vents
breathed slowly, the newts cooled the lava and the ticks kept the coals warm. The fog broke the rhythm.

### `cinder_newt`: 32 px, local
A newt that bathes in lava, then cools off in the teal spring; newts paved the springs by sitting in the lava until it
set. A long, low body, glowing orange cracks along a dark ash-red back, a wet teal belly, violet eyes and a fog wisp.
- **idle:** its throat pulses and the cracks glow and fade.
- **move:** a wriggling crawl.
- **warn** (0.6 s, Cinder Spit): its throat glows bright gold.
- **attack:** it spits a fireball. The ball itself is drawn by the game, so the strip shows the spit and the recoil.
- **hurt:** it hisses.
- **leave:** the cracks cool to dark rock, the violet clears, and it slips away tail first.

### `ember_tick`: 32 px, local
A little tick that hatches in coal beds and keeps the coals warm; muddled, it bursts. A round coal-black body with
glowing seams, six tiny legs, violet pinprick eyes and a thread of fog.
- **idle:** it twitches.
- **move:** a fast skitter.
- **warn** (0.8 s, Tick Pop): it swells and flashes red-white.
- **attack:** it leaps (the pop leaves fire, drawn by the game).
- **hurt:** sparks fly.
- **leave:** its glow dims to cold grey and it skitters home into the ash.

### `vent_toad`: 48 px, local
A great toad that lives inside a steam vent. The vents breathe because the toads breathe, so the area's hazard is
their breathing. A broad, warty body of cooled-lava brown with gold and ember spots, steam curling from its back,
heavy-lidded violet eyes, and a fog wisp mixed into the steam.
- **idle:** a slow breath, with the steam puffing in rhythm.
- **move:** a heavy hop.
- **warn** (1 s, Vent Burst): it sinks into the ground with only the steam showing.
- **attack:** it bursts up out of the ground, mouth open.
- **hurt:** a puff of steam.
- **leave:** one long calm breath out, the violet clears, and it settles down into its vent.
- Its lava lob uses its **attack** strip too: the blob is drawn by the game.

---

## 3. Stormwatch tarn (tier 2): "the watch with no one to call it"

Colours: slate blue, heather olive and lightning yellow. Muffle watchmen used to call the storms by name from the
towers, so the lightning knew where to strike. The watchmen are long gone, and the fog took the names.

### `static_sprite`: 32 px, local, flier
A spark born when lightning strikes the watchmen's iron rods: playful and quick. A small crackling ball of pale yellow
and sky blue, with jagged little arms of light, violet eyes and a wisp of fog crackling with it.
- **idle and move:** it flickers and jitters.
- **warn** (1 s, Spark Ball): sparks gather over its head into a ball.
- **attack:** it tosses the ball (the ball is drawn by the game).
- **hurt:** it blinks out and back.
- **leave:** it fizzles down into a single spark and zips off, as into the nearest rod.

### `storm_ram`: 48 px, local
A ram that grazes the heather on the high ground and butts the thunder back into the sky. A shaggy pale fleece tinged
with storm blue, curled horns sparking at the tips, a dark face, violet eyes, and fog in the fleece.
- **idle:** it chews and its fleece shifts in the wind.
- **move:** a trot.
- **warn** (1 s, Thunder Ring): it rears up on its hind legs, horns crackling.
- **attack:** it slams down. The ring of lightning is drawn by the game.
- **hurt:** it staggers.
- **leave:** it shakes the fog out of its fleece and bounds away uphill.

### `tower_rook`: 32 px, local, flier
A rook that rang the watchtowers' bells to warn of storms; its clang is now aimed at you. A glossy black bird with
slate-blue sheen, a small bronze bell hanging from its foot or neck, violet eyes and a ragged fog wisp.
- **idle and move:** a flapping hover.
- **warn** (0.9 s, Bell Strike): it swings the bell back.
- **attack:** a clang (the bell swings, with a shock ring around it); the lightning marks are drawn by the game.
- **hurt:** feathers fly.
- **leave:** it rings the bell once, properly (a clean gold shine), and flies off.

---

## 4. Crystal grotto (tier 3): "the dark under the hill"

Colours: deep blue, violet, crystal cyan and pink geodes. Remember that the grotto is dark: the player sees in a circle
of light, so a foe's own glow should carry it. The grotto glitters because of what lives in it.

### `geode_beetle`: 48 px, local
A beetle that eats crystal and grows a geode in its shell, which it sheds like an old coat. A domed, rough grey shell
split along the top to show pink and cyan crystal inside, short strong legs, violet eyes and a fog wisp.
- **idle:** the crystals glint.
- **move:** a heavy crawl.
- **warn** (1.4 s, Geode Roll): it curls into a ball, with the crystal side facing out front (hits from the front
  bounce off now, so the curl must read clearly).
- **attack:** it uncurls into a roll (a rolling geode ball).
- **hurt:** chips of crystal fly.
- **leave:** it crawls out of its shell and walks away; the shell stays behind as a geode (the areas team draws that
  as a prop).
- Stand-in note: hitting it from the side is the way, so its face should be clearly on one end.

### `glow_bat`: 32 px, local, flier
A bat that eats glow-worm threads and carries the light in its wings; bats lit the grotto for the Muffle miners. Dark
plum wings with glowing cyan veins, a small furry body, big ears, violet eyes (narrow, not friendly) and a wisp of fog.
- **idle and move:** an erratic flutter, with the wing glow pulsing.
- **warn** (0.4 s, Shriek): the ears flatten and the mouth opens; its glow flares.
- **attack:** a shriek (sound-wave lines in front; the cone is drawn by the game).
- **hurt:** it tumbles.
- **leave:** it flies up and hangs upside down, glowing steadily like a lantern.

### `crystal_lurker`: 48 px, local, wall turret
A crystal cluster that is secretly alive, creeping along the walls an inch a year; some clusters you pass are lurkers
asleep. A cluster of cyan-white crystal spikes on a rock base, with one crystal holding a violet glint like an eye.
It never walks, so it has **no move strip**: the game uses idle.
- **idle:** a faint shimmer, so it looks almost like an ordinary cluster.
- **warn** (1 s, Crystal Shard): it shrinks and pulls in, its crystals drawing tight.
- **attack:** it springs open and fires a shard (the shard is drawn by the game).
- **hurt:** cracks.
- **leave:** the violet glint fades and it becomes an ordinary cluster, which lights up when struck (the last frame
  should match the areas team's plain crystal cluster prop if one exists).

### The Collector's making from tier 3: `quill_knight` (64 px, making)
A great quill the Collector writes with, set on legs and plated in ink: it writes the fog's borders. A tall feather
quill, the nib its head and the vane its cloak, ink-stained armour plates on its body, and spindly black legs. Violet
ink drips from the nib.
- **idle:** the vane stirs.
- **move:** a stiff, tall stride.
- **warn** (1 s, Inkline): it raises itself up, nib high.
- **attack:** it plunges the nib into the ground; the line of ink spikes racing toward you is drawn by the game.
- **hurt:** an ink splash.
- **leave:** it comes apart: the plates fall away as letters and the feather drifts down.

---

## 5. Mistmere (tier 3): "the marsh where the wisps lost their places"

Colours: violet (not the app's plum), moon white and glowing blue caps. Wisps hang over locked places; here the fog is
so thick they've lost them.

### `lure_wisp`: 32 px, local, flier
A wisp that has forgotten which locked place it was guarding, and lures you about trying to find it. A small cool
flame of pale blue and moon white, with a trailing tail. Two violet points for eyes, and the fog woven into its tail.
**Not** the friendly wisps of the main game: thinner, sharper and colder.
- **idle and move:** a flickering bob.
- **warn** (0.6 s, Double Slash): it stretches thin and chimes, with a small ring of light.
- **attack:** two quick slashes (curved streaks of light).
- **hurt:** it gutters.
- **leave:** it brightens warmly and drifts off steadily, as back to its place.
- Its blinks leave afterimages: the game draws faded copies of idle, so no extra strip is needed.

### `bog_maw`: 64 px, local, sleeping turret
A huge old marsh pike that sleeps under the black water; the Muffles built their boardwalks around its sleeping
spots. A long dark blue-green head rising out of the water with a wide underbite full of needle teeth, mossy weed on
its brow, violet eyes, and fog rising off it. It never walks: it rises and sinks where it sleeps.
- **idle** (awake): it sways, half out of the water.
- **move:** use idle. While it is asleep the game draws only a ring of bubbles, so no strip is needed for that.
- **warn** (1 s, Maw Spit): its cheeks swell and its mouth opens.
- **attack:** a jet of black water spat forward (the line is drawn by the game).
- **hurt:** it recoils.
- **leave:** its eyes clear and it sinks back under, peacefully. The last frames are only ripples.

### `moon_moth`: 48 px, local, flier
A moth that pollinates the moon-white lilies at night; where moths gather, fog gathers too. Broad pale wings with soft
violet eye-spots, a furry white body and feathered antennae, glowing faintly. Fog trails behind its wings.
- **idle and move:** a slow, heavy wingbeat.
- **warn** (2 s, Twin Orbs): an orb of violet-white light grows in each wing.
- **attack:** the wings snap and the orbs fly off (the two bursts are drawn by the game).
- **hurt:** wing dust.
- **leave:** its glow turns clean white and it flutters up and away; the fog thins round it.

---

## 6. Tier 4: the Sunken dungeon, the Old fort and the Echo mines

These come in a longer run or a loop.

### The Sunken dungeon: why the crypt is flooded
Colours: cool greys, torch orange and moss green. Two of its three are **nameless things** (decision 16): objects whose
names the fog took, which forgot what they were for.

#### `empty_helm`: 48 px, nameless thing
The armour of the crypt's old guard. The fog took the word for *guard* and filled the armour instead; it walks the
round it always walked. A dented, mossy suit of armour with an open helm and only violet fog inside, glowing where a
face would be. A length of chain hangs from one gauntlet.
- **idle:** fog curls out of the joints.
- **move:** a clanking march.
- **warn** (1 s, Chain Sweep): it winds the chain up overhead.
- **attack:** it sweeps the chain round (the ring with a gap is drawn by the game).
- **hurt:** a clang and a dent.
- **leave:** the fog drains out and the armour falls into a heap.

#### `grate_rats`: 32 px, local, come in twos and threes
Rats living in the drains. They gnaw the grates, so the water gates open and shut at random. Lean grey rats with
pink tails and ears, wet fur, violet eyes and a thin wisp of fog. Scrappy, not cute.
- **idle:** sniffing.
- **move:** a fast scurry.
- **warn** (0.35 s, Rat Lunge): it bunches up.
- **attack:** a short lunge.
- **hurt:** a squeak-jump.
- **leave:** it scatters away, the fog lifting.

#### `gargoyle`: 48 px, nameless thing, sleeps as a statue
One of the dungeon's stone drain-spouts, woken by the fog. They forgot they were spouts, so the water pours inside:
**this is why the dungeon is flooded**. A crouched stone beast with folded wings and a gaping spout mouth, water
dribbling from its mouth, and moss in its cracks. The violet glaze shows in its eye sockets only when awake.
- **idle** (awake): it shifts, and stone grinds.
- **move:** a crouched prowl.
- **Asleep:** the game draws **idle frame 1** with no violet. So **idle frame 1 must look like a plain statue**: eyes
  dark, perfectly still.
- **warn** (1 s, Gargoyle Slam): it crouches low, wings spread (the growing shadow is drawn by the game).
- **attack:** it leaps and slams down.
- **hurt:** chips fly.
- **leave:** it freezes back into a spout pose and the dribble of water stops.

### The Old fort: the Collector's stronghold
Colours: warm stone, faded violet banners and iron.

#### `banner_bearer`: 32 px, local
A magpie, who loves anything that glints. The Collector's banners are stitched with stolen letters that glint, so the
muddled magpies carry them everywhere. Black and white with a blue-green sheen on wings and tail, a violet eye glaze,
and fog in its tail feathers.
- **idle:** head cocks and tail flicks.
- **move:** hops (it walks; it doesn't fly here).
- **warn** (1 s, Plant Banner): it raises a small banner pole high.
- **attack:** it plants it down.
- **hurt:** a squawk.
- **leave:** it drops what it holds and flies off.

#### `banner`: 32 px, the planted banner (a thing to knock down)
A violet Collector's banner on a short pole, with a jar sign and a few glinting gold letters stitched on.
- **idle:** it flaps.
- **hurt:** it shakes.
- **leave:** it topples and its letters scatter.
- No move, warn or attack strips.

#### `crossbow_scarecrow`: 48 px, nameless thing, turret
The fort's old straw practice dummy. The fog took the word for *practice*, so it shoots back. A straw-stuffed sack
body on a post, a burlap head with stitched eyes glowing violet, and an old crossbow strapped to one arm. It never
walks, so it has **no move strip**.
- **idle:** straw sways.
- **warn** (1 s, Bolt): it raises the crossbow (the red line is drawn by the game).
- **attack:** it fires, with straw puffing from the recoil.
- **hurt:** straw flies.
- **leave:** it slumps on its post.

#### `shield_guard`: 48 px, local
A tortoise that took one of the fort's dropped shields as a shell, like the shore's lantern crabs. A big, old, battered
round shield (iron rim, faded violet paint) across its front. Its head pokes out over the top, with violet eyes and a
fog wisp. **Its front must clearly read as all shield**, because hits from the front are blocked.
- **idle:** it shuffles.
- **move:** a slow plod.
- **warn** (0.8 s, Shield Bash): it braces behind the shield.
- **attack:** a shove forward with the shield.
- **hurt:** sparks off the rim.
- **leave:** it pulls into its shield, the violet clears, and it sits still like a crate.

### The Echo mines: the mines that echo the wrong thing
Colours: browns, ore copper and green, and lantern gold.

#### `echo_bat`: 32 px, local, flier
A bat that learned the miners' words from the echoes and repeated them, guiding miners home; with no words to echo, it
copies your moves. Dusty brown-plum with big ears ringed with faint sound ripples, violet eyes and a fog wisp.
Different from the grotto's glow bat: no glow, bigger ears.
- **idle:** it hangs upside down, wrapped in its wings.
- **move:** flight.
- **warn** (1 s, Echo): its ears flare and ripples come off them.
- **attack:** a burst of ripples (the copied move is drawn by the game as a faint copy of yours).
- **hurt:** it flinches.
- **leave:** it flies home and the ripples die away.

#### `cave_grub`: 48 px, local
A huge grub that dug the mines' first tunnels; the miners followed them. Their tunnels run above the mine, so the roof
is cracked where they dig. A pale, segmented, chunky grub with rocky plates on its back, small dark mandibles, violet
eyes and fog between its segments.
- **idle:** it pulses.
- **move:** an inching crawl.
- **warn** (1 s, Rock Bombs): it hunches and its back plates loosen.
- **attack:** it drops rock bombs behind it.
- **hurt:** a wince.
- **leave:** it rumbles (shaking frames, then dust) and burrows away upward.

#### `ore_slinger`: 48 px, local
A mole who collects ore in heaps like treasure; muddled, it throws it. Dark velvet fur, a pink star nose, big digging
claws, a miner's scrap of cloth round its neck, small violet eyes and a fog wisp.
- **idle:** it sniffs.
- **move:** a waddle.
- **warn** (1.5 s, Ore Drop): it slams both claws into the ground.
- **attack:** it flings a big lump of copper and green ore high.
- **hurt:** dust.
- **leave:** it burrows into the ground.

---

## 7. The Archive (the last area): the Collector's own house

Colours: ink black, violet jar-glow, parchment and wax red.

### `index_mites`: 32 px frame, local, come in crowds (drawn small, about 12 px a mite)
Crumbs of letters that fell off as the Collector filed his jars, come to life; they nibble the shelves' labels. Tiny
mites shaped like letters (draw a few glyph-like shapes from the Muffle letters, not real alphabets), in parchment and
ink, with tiny legs and violet pinpricks for eyes.
- **idle:** it twitches.
- **move:** a fast skitter.
- **warn** (0.3 s): it rears up.
- **attack:** a nip.
- **hurt:** it flips over.
- **leave:** it pops into one loose letter.

### `shelf_golem`: 64 px, local
One of the Archive's own shelves, stood up to guard its jars. A tall dark-wood bookshelf on stumpy wooden legs,
crammed with books and a few glowing jars, with spilt ink pots on its top shelf. The violet glaze shows between the
books, like eyes in the dark gap.
- **idle:** it creaks and its books shift.
- **move:** a lurching stride.
- **warn** (3 s, Ink Wave): it leans back and the ink pots on top rattle and overflow.
- **attack:** it throws its ink forward; the wavy line of ink balls is drawn by the game.
- **hurt:** books fall.
- **leave:** it sits back down as an ordinary shelf.

### The Collector's jars (in his fight)
- `collector_jar`, 32 px: one of his word-jars, set out round him in his fight. A tall glass jar with a wax-sealed
  lid and a violet glow swirling inside. Strips: **idle** (4, the glow swirls), **hurt** (2, cracks), **leave** (5:
  the jar-smash, with glass bursting and letters scattering).
- **Jar-smash effect:** `web/game-art/adventure/fx/jar_smash.png`, 48 px frames × 6, played once where a jar breaks:
  shards, violet light and letters flying out.

---

## 8. The elite crowns ("Fog-crowned", plan 6.3)

A Fog-crowned foe wears a floating crown of fog in one element's colours. It is the same for every foe; the game puts
it above the foe's head and tints a glow on the ground under it.

- **Path:** `web/game-art/adventure/crowns/<element>.png`.
- **Frames:** 24 px, 4 frames looping (180 ms a frame). Draw it centred; the game places it.

| element | the crown | what the crown does in play (so its look suggests it) |
|---|---|---|
| `ember` | a ring of small flames | leaves burning ground where it attacks |
| `tide` | a circlet of curling water with drops | its hits slow |
| `spark` | a crackling crown of tiny bolts | a spark jumps to you after each attack |
| `grove` | thorns and a sprouting leaf | heals the foes near it |
| `stone` | jagged crystal points | turns some of the damage back at you |
| `dusk` | wisps of violet smoke | fades between its attacks |

---

## 9. The two new guardians (96 px)

These follow the raid bosses' layout, so the battle screen draws them as it draws the Si'lat:
- **Path:** `web/game-art/boss/<id>/<anim>.png`, 96 px frames side by side.
- **Strips:** `idle.png` (4, loops 180 ms), `attack.png` (6, its attacks), `hit.png` (2, hurt), `faint.png` (6, down:
  the last frame is held).

Both are **wild guardians, not the Collector's** (WORLD-BIBLE.md, section 3): the fog muddled them, so they guard against
everyone. Violet eyes and fog, as the locals have, and no jars or makings' marks.

### `tide_leviathan`: the Lantern bay shore's guardian, walking form
The bay's old guardian, a great fish that once guided boats home. The fog made it forget the harbour, so at low tide it
hauls itself onto the flats, looking for boats to guide (WORLD-BIBLE.md 4.1). **It is the same creature as the Lantern
bay pond's guardian fish** (`web/game-art/fish/leviathan.png`): fishing shows its sea form, Adventure its walking
form. Keep its head, colours and markings so the two read as one animal, now hauling itself along on strong
fin-limbs. Sea water streams off it, there are barnacles on its back, and fog clings to its spine.
- **attack:** it rears and slams, or a surge from its mouth.
- **faint:** it slumps, the fog streams off its back, and it turns its head toward the sea.

### `geode_warden`: the Crystal grotto's guardian
A beetle grown so old its geode became a hill: a great domed back split open by a cavern of pink, cyan and violet
crystals, stumpy pillar legs, and small, deep-set violet eyes under a heavy brow. Glow-worm threads hang from its
crystal back. Muddled, it guards the deep pool against everyone.
- **attack:** it rears up and crashes down, crystals flashing.
- **faint:** it settles low and its crystals dim to a soft glow.

---

## 10. The Word Collector (128 px)

The final boss (decision 8), met at the end of the Archive. He bottles the sleeping words in jars. He's never beaten
for good: at the end he flees ("Words always find their way home ... but I collect faster").

- **Path:** `web/game-art/boss/word_collector/<anim>.png`, 128 px frames, the same layout as the guardians.

**Who he is (WORLD-BIBLE.md 2.3, decision W1):** a tall, quiet stranger, the last speaker of a dead language, the Old
Hand of a grey city of scribes. He spent his life on ink that holds a word and glass that keeps it from changing. He
is **not evil**: he is grieving, proud and wrong. He means to save the words, and he is the reason they are lost.

**His look (a proposal; the asset chat and the owner decide):** a tall, thin scribe in a long ink-black coat whose
lining is pinned all over with labels in his careful hand, and ink-stained fingers holding a quill. His face is half
hidden: a high collar, a scribe's hood or spectacles catching the jar-light, with no monster mouth. Jars hang from his
belt and coat, each glowing softly in a different faint colour (the jars' many colours, WORLD-BIBLE 4.10), and loose
letters drift off him like dust. He should look sad and clever, not monstrous: this is a story world for learners.

| strip | frames | what it shows |
|---|---|---|
| `idle.png` | 4 | the coat sways, the jars glow and letters drift |
| `attack.png` ("cast") | 6 | he raises a jar or a quill and casts: a flourish of ink and letters |
| `hit.png` ("hurt") | 2 | he flinches, his coat flaring |
| `faint.png` ("flee") | 6 | he doesn't fall: he sweeps his coat round and vanishes into violet fog. The last frame is only fog and a few letters |

The jar-smash effect and his jars are in section 7.
