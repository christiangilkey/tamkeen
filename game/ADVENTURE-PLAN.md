# Adventure mode: the game plan (2026-12-10, planning only, no game code yet)

**In plain words.** Adventure is a new way to play the creature game. You take your team of three into the fog, walk
around big maps with the same movement and moves as today's battles, fight wild creatures (they drop **loose
letters**, the words' letters the fog stole), open chests, find secret caves and puzzles, and pick up **items that make
you stronger for the rest of that run**. Friends and guild-mates can join. The run gets harder every minute, like Risk of Rain 2. To
move on from each area you wake a **Waystone** by answering **5 of your real flashcards** (counted reviews, the same
ones the Vocab tab would give you); chests ask for a card too. While you answer, an **energy shield** wraps your
creatures and nothing can hurt them. The last area is the Word Collector's Archive. When the run ends, its items are
gone, but every item you have found stays in your **Item book**. You keep the usual rewards from the cards you
answered, coins from the fights, and, for beating the Word Collector, special skins. Areas follow the six fishing spots, then add caves, a dungeon and a fort.

Nothing here is built yet. **The owner answered decisions 1-10 on 2026-12-10** (section 14). He answered
11-13 the same day: Loose letters, all three door ideas, up to 4 players together.

The owner's words (2026-12-10): "I want an adventure mode where the player cn go around exploring areas and it get more
powerful collection items and it will be like a roguelke using he current battle type movement already, But therewill be
chests, enemies and tons of different varying areas and maybe lets follow the themes and areas of the current fishing
loctions to stay closer to the lore but also witih some other additions like dungeon, caves, forts maybe, I want to
fololow the progression of the game risk of rain 2, research how that progression works and we will replicate that where
there are tons of items which progressively get the player stringer but it will be in a way where they still learn, I
also want to find a way to integrate actual counted reviews with flashcards into this one as well in certain parts,
battling will still be the same as it is now in the adventure mode but there will be some things which requrire actual
review cards to be done. Lets gameplan how we will do this as it will be a very large proheject requireing tons of
assets, maybe new lore, and ways of integratig new features"

---

## 1. How Risk of Rain 2's progression works (research, with sources)

Most numbers are from the official wiki (riskofrain2.wiki.gg). Where a number could not be confirmed, it says so.

### 1.1 Items and how they stack
- **Six item colours.** Counts with all the DLCs: Common (white) 36, Uncommon (green) 42, Legendary (red) 36, Boss
  (yellow) 25, Lunar (blue) 20 and Void (purple) 14. On top of those come 30 Equipment, 5 Lunar Equipment and 11 Elite
  Equipment. Source: https://riskofrain2.wiki.gg/wiki/Items
- **Items stack without limit, in three ways:**
  - **Linear: each copy adds the same amount.** Soldier's Syringe gives +15% attack speed a copy
    (https://riskofrain2.wiki.gg/wiki/Soldier%27s_Syringe). Tri-Tip Dagger gives +10% bleed chance a copy, so 10 of them
    make it certain (https://riskofrain2.wiki.gg/wiki/Tri-Tip_Dagger). Bustling Fungus heals 4.5% a second, +2.25% a
    copy, once you stand still for 1 s (https://riskofrain2.wiki.gg/wiki/Bustling_Fungus).
  - **Hyperbolic: each copy adds less, and it never reaches 100%.** Tougher Times blocks a hit with chance
    1 − 1/(0.15·n + 1): 13% with one, 23% with two, 43% with five, 60% with ten
    (https://riskofrain2.wiki.gg/wiki/Tougher_Times).
  - **Exponential: each copy multiplies.** Fuel Cell multiplies the equipment cooldown by 0.85 a copy, so 60 s becomes
    about 51 s with one and about 37 s with three (https://riskofrain2.wiki.gg/wiki/Fuel_Cell). Shaped Glass (Lunar)
    doubles damage and halves max health per copy (https://riskofrain2.wiki.gg/wiki/Shaped_Glass).
- **Lunar items are strong, with a real drawback.** You buy them from Lunar Pods or the Bazaar with Lunar Coins, a
  currency that carries over between runs (https://riskofrain2.wiki.gg/wiki/Items, https://riskofrain2.wiki.gg/wiki/Lunar_Pod).
- **Void items replace their partner item.** Picking one up turns every copy of its normal partner into the void
  version: Needletick replaces Tri-Tip Daggers and gives a 10% chance a copy to collapse a foe for 400% damage
  (https://riskofrain2.wiki.gg/wiki/Tri-Tip_Dagger). A Void Cradle costs 50% of your health
  (https://riskofrain2.wiki.gg/wiki/Void_Cradle). That the change is permanent comes from secondary sources, not the wiki
  (https://rogueranker.com/void-items-ror2/).

### 1.2 Chests and their cost
| Thing | Base cost | What comes out |
|---|---|---|
| Small chest | $25 | 79.2% Common, 19.8% Uncommon, 0.99% Legendary |
| Large chest | $50 | 80% Uncommon, 20% Legendary |
| Legendary chest | $400 | always Legendary; stage 4 and later only |
| Equipment barrel | $25 | always equipment |
| Category chest (damage / healing / utility) | $30 | only that kind of item |
| Multishop terminals | $25 / $50 | three items shown, you take one; the others close |
| Adaptive chest | $50 | items cycle faster and faster; you stop it on the one you want |
| Cloaked chest | free | hidden until found; small-chest odds |

Source: https://riskofrain2.wiki.gg/wiki/Chests

- **Price rises with the clock.** Each chest costs baseCost × difficulty^1.25, fixed when the stage loads
  (https://riskofrain2.wiki.gg/wiki/Difficulty).
- **Gold comes from kills.** When you start the teleporter, unspent gold turns into experience at 2:1, so you spend
  before you leave (https://riskofrain2.wiki.gg/wiki/Gold). The gold-per-kill formula wasn't found.

### 1.3 Difficulty rises with time
Source for this section: https://riskofrain2.wiki.gg/wiki/Difficulty

- **The difficulty number:** `coeff = (playerFactor + minutes × 0.0506 × difficultyValue × players^0.2) × 1.15^stagesCleared`.
  - `playerFactor` is 1 + 0.3 for each extra player.
  - `difficultyValue` is Drizzle 1, Rainstorm 2, Monsoon 3, so solo it adds about +0.05, +0.10 or +0.15 a minute.
  - Each stage cleared also multiplies it by 1.15.
  - The wiki page drops the powers' superscripts, so I read them from context.
- **A label at the top of the screen counts up:** Easy, Normal, Hard, Very Hard, Insane, Impossible, I SEE YOU,
  I'M COMING FOR YOU, HAHAHAHA. When each label changes wasn't confirmed.
- **Enemy level** = 1 + (coeff − playerFactor) / 0.33.
- **Two "directors" spend points.** Source: https://riskofrain2.wiki.gg/wiki/Directors
  - **The scene director lays out each map.** It spends interactable points on chests and shrines (Distant Roost 220,
    Sky Meadow 520) and monster points on the first enemies.
  - **Combat directors spawn enemies during play.** They earn points every second: 0.75 × (1 + 0.4 × coeff), ×2.0 during
    the teleporter. Enemies cost points: a Beetle 8, a Lemurian 11, a Greater Wisp 200, a Stone Titan 600. An elite
    costs ×6. The teleporter boss gets 600 × √coeff.

### 1.4 Stages, the teleporter, loops
- **Five stages, each picked from a few maps, then the final stage.** For example, stage 1 is Distant Roost, Titanic
  Plains or Siphoned Forest, and stage 5 is Sky Meadow. The final stage is Commencement, where Mithrix is fought.
  Variants appear after looping. Source: https://riskofrain2.wiki.gg/wiki/Environments
- **The teleporter is the exit.** Source: https://riskofrain2.wiki.gg/wiki/Teleporter
  - Starting it summons the stage's boss.
  - You hold a circle for 90 s while enemies pour in.
  - The boss drops one Uncommon per player, and each has a 15% chance to be its own Boss item.
- **Looping:** at the end of stage 5 you can go to the final stage or loop back to stage 1 with all your items and a
  harder clock.
- **Hidden realms:** the Bazaar, the Gilded Coast and A Moment, Fractured are reached by portals. They stop the clock
  and don't count as stages.

### 1.5 Shrines, printers, scrappers, cauldrons
- **Shrine of Chance:** pay $17 (+40% each use); 45% of tries give nothing.
  https://riskofrain2.wiki.gg/wiki/Shrine_of_Chance
- **Shrine of Blood:** pay health for gold. https://riskofrain2.wiki.gg/wiki/Shrine_of_Blood
- **Shrine of the Mountain:** the boss is twice as strong, and you get twice the boss items.
  https://riskofrain2.wiki.gg/wiki/Shrine_of_the_Mountain
- **Shrine of Combat:** calls a group of enemies. https://riskofrain2.wiki.gg/wiki/Shrine_of_Combat
- **Shrine of Order:** turns all your items of each tier into copies of one item.
  https://riskofrain2.wiki.gg/wiki/Shrine_of_Order
- **Shrine of the Woods:** a healing ring. https://riskofrain2.wiki.gg/wiki/Shrine_of_the_Woods
- **Altar of Gold:** opens a portal to a hidden realm. https://riskofrain2.wiki.gg/wiki/Altar_of_Gold
- **3D Printer:** shows one item and takes one of yours of the same tier, using scrap first.
  https://riskofrain2.wiki.gg/wiki/Printer
- **Scrapper:** turns items into scrap of the same tier. https://riskofrain2.wiki.gg/wiki/Scrapper
- **Cauldron:** 3 Commons for 1 Uncommon, 5 Uncommons for 1 Legendary, and so on.
  https://riskofrain2.wiki.gg/wiki/Cauldron
- **Cleansing Pool:** takes away a Lunar item and gives a Pearl. https://riskofrain2.wiki.gg/wiki/Cleansing_Pool

### 1.6 Equipment
You carry one active item with a cooldown. A Fuel Cell gives it one more charge and a shorter cooldown. Preon
Accumulator is the extreme case: a 140 s cooldown and an 8000% blast (https://riskofrain2.wiki.gg/wiki/Preon_Accumulator).
That a new equipment replaces the old one is only partly confirmed.

### 1.7 Why it feels good (design sources)
- **The clock is the enemy.** "The player never really feels safe": you keep weighing looting more against outrunning
  the difficulty (Hopoo Games in Game Developer, 2019:
  https://www.gamedeveloper.com/disciplines/how-moving-from-2d-to-3d-shaped-the-design-of-i-risk-of-rain-2-i-).
- **Choices everywhere.** "Giving players a choice is always something we want." Every chest is spend-now or save, and
  every item shows on the character (same article).
- **Snowballing.** "A game about the snowball effect": stacking is deliberately unbalanced, and that is the fun. Early
  stages are for finding your build (Vice: https://vice.com/en/article/7xgvbz/risk-of-rain-2-makes-you-a-force-of-nature).
- **Skill and luck together.** Rushing with few items is a real choice. New items were made so as not to make old ones
  useless (Game Developer interview: https://gamedeveloper.com/design/risk-of-rain-interview).
- **What goes wrong.** Runs drag once you are unstoppable, printers can eat a good item, and you get bad luck with
  scrappers (PlayLab!: https://blogs.tuni.fi/playlab/features/risk-of-rain-2-and-games-as-a-waste-of-time/; Steam forum
  opinions).

### 1.8 What we copy, what we change
| Risk of Rain 2 | Tamkeen Adventure | Why it fits or changes |
|---|---|---|
| Clock-driven difficulty | **The Fog clock**: the fog thickens each minute; label "Mist → Haze → Fog → Thick fog → Murk → Deep fog → The Forgetting" | Lore fit. **The clock stops while you answer cards**, so studying is never punished |
| Gold from kills, chests cost gold × coeff^1.25 | **Loose letters** (the owner chose it, decision 11): the stolen letters a fog-muddled creature drops when the fog leaves it; run-only | No money and no coins inside the run; nothing is ever bought with real money |
| White / green / red / yellow / lunar / void | Common / Uncommon / Legendary (the loot.js tier names and colours) / Guardian / Fog-touched / Echo | Same names as the rolls already use |
| Stacking linear, hyperbolic, exponential | The same three rules, written on every item card | Readable growth |
| Teleporter + boss + 90 s hold | **Waystone**: wake it with **real flashcards**, then its guardian comes | The owner's "things which require actual review cards" |
| Shrines | **Word shrines** (cards for a choice of items), **Brazier of challenge** (harder guardian, more items) | Shrine of Chance left out: no gambling feel |
| Printer, scrapper, cauldron | **Muffle forge** (swap an item for one shown), **Scrap pile**, **Cauldron** at camp | Same jobs |
| Equipment | **Relic**: one active item with a cooldown (decision 10) | Mobile button space |
| Lunar coins (kept between runs) | **Fog altar**: a Fog-touched item costs one of *your hardest words*, answered for real | No meta currency to grind; the price is learning |
| Hidden realms | **The Quiet Market** (between areas) and **the Lost Steps** (a secret fog portal) | Stops the clock, as in RoR2 |
| Loop after stage 5 | **Go deeper**: after the Archive, loop to a harder first area with your items | Optional |

---

## 2. What Tamkeen already has that Adventure reuses

These are facts from the code (paths under `web/js/game/` unless shown otherwise).

| Need | What exists | Where |
|---|---|---|
| Real-time battles: walking, aiming, hold = heavy, 3 attacks + 1 other | `newLiveBattle({mine, theirs, map, ...})`; question on each move press (5 s), aim moment 1.5 s, hold 0.4 s | `livebattle.js:213`, `:34-50`, `data.js:604-622` |
| Battle screen, camera, touch (drag to walk, second finger aims), keys, gamepad | `runLiveBattle(setup, vocab)`, Canvas 2D, `VIEW_LONG` camera | `livebattle-ui.js:172`, `:42-55`, `:2129-2170` |
| A way to put a battle inside another mode | `setup.net` (start / engine / view / result / finish), as raids do | `raidlive.js:94 practiceNet` |
| One arena shared with an extra walker | `newCrowdBattle`: each player fights a **stand-in** of the boss, whose health is copied in and out | `crowdbattle.js:54`, `:72` |
| Telegraphed red danger zones | `openZones`, `ZONE_KINDS` | `crowdbattle.js:184-187` |
| Big seeded maps in 12 themes, with dungeon rooms, fort walls, roofs, axes, spikes, secret rooms behind cracked walls | `generateMap(seed, {theme, cols, rows})` | `battlemap.js:2500`, `THEMES :2136` |
| Creature battle stats, teams of 3, wild teams | `fighter()`, `fighters()`, `TEAM_SIZE`, `wildTeam()` | `battle.js:153`, `:21`, `:241` |
| Learning already makes creatures stronger | `knownScale` / `cardScale` (up to ×2 with known words) | `battle.js:28`, `livebattle.js:93` |
| Real counted flashcards docked under a game | `dockReview(...)` → the real reviewer, FSRS, `/reviews`, XP, roll | `reviewplay.js:111`, `pages/review.js:213`, `grade() :1070` |
| "Is anything due?" | `cardsWaiting()` | `reviewplay.js:67` |
| Nothing due: practice that doesn't change schedules | `practice_again` (`again: true`), `practice_round` capped at Uncommon | `reviewplay.js:102`, `spotcheck.js:103` |
| Honesty checks on "Remembered" | spot checks every ~6th card | `spotcheck.js` |
| Rolls, tiers, reveal | `rollAnswer`, `TIERS`, `reveal()` | `loot.js:28`, `:324`, `reveal.js:223` |
| The six spots, their looks, weather and guardians | `PONDS`, `pondscenes.js` (tile maps, lights, rain, mist, steam, fog, drips) | `fishdata.js:12`, `pondscenes.js` |
| Fog wisps art and drawing | `fog_wisps.png`, `fogScene()` | `glyphfog-ui.js:12` |
| Bosses drawn at 96 px with idle / hurt / down | The Forgetting, Marid, Ifrit, Si'lat, Nasnas (+ The Mumbler, Static, Blank Page) | `web/game-art/boss/`, `raid.js:47` |
| Game save, merged across devices | `settings.game_state` → `saveGame()`; `merge.js` | `game.js:43`, `:109` |
| Prototype switches | `PROTOTYPES` + `feature(id)` | `web/js/prototype.js:15`, `:142` |
| Balance by simulation | `move-audit.mjs`, `gym-trials.mjs`, `raid-sim.mjs` | `tools/game_sim/`, `tools/` |

**What doesn't exist yet:**
- Several foes fighting you at once (live battles are 1 v 1 with swaps).
- Free walking in a battle map with no fight running.
- Stat-bearing items: wearables are cosmetic only, by rule (`data.js:112-122`).
- A hook for "do this when I hit / get hit" in the battle engine.

---

## 3. The run loop

```
Camp (pick team of 3, see the Item book)
  -> Area 1 (explore, fight, letters, chests, shrines, seals)
     -> Waystone: answer 5 real cards to wake it (energy shield, clock stops) -> its guardian -> guardian's item
        -> "Switch your words?" (the games' word picker, openWordChoice)
        -> Choose one of two doors (section 4.1) -> Quiet Market sometimes (clock stops)
  -> Area 2 -> Waystone -> Area 3 -> Waystone
  -> The Archive: the Word Collector, the final boss (decision 8)
  -> Run ends: summary, Item book entries, usual rewards (decision 7); or "Go deeper" (loop)
```

- **Inside an area.** Your lead creature walks the map with today's movement (drag to walk, keys, stick). Wild foes
  wander. Come close and a fight starts *where you stand*, with today's battle rules: moves, questions on each move,
  aiming, heavy holds and swapping. Win and the fog leaves the creature: it drops its **loose letters** and runs
  home. Chests cost letters and a real card. The fog clock ticks while you walk and fight, and the run gets more
  intense the longer you take, as in Risk of Rain 2.
- **Losing.** When all three creatures faint, the run ends. You keep the Item book entries and whatever the run earned
  under decision 7. Creatures are never hurt outside the run, and hunger and talents work as in other battles.
- **Pausing.** The run saves at every Waystone (decision 4), so a phone user can stop between areas and carry on
  later on any device.

---

## 4. Areas

Each area is a `generateMap` map in an existing theme, laid out by an "area director" (section 6). It gets the spot's
own water colours, lights and weather from `pondscenes.js`, and a guardian at its Waystone. Size: 90 × 54 tiles
(today's large battle map) for a short run.

| Tier | Area | Map theme(s) | Element of most foes | Weather / light | Guardian at the Waystone |
|---|---|---|---|---|---|
| 1 | **Lantern bay shore**: the coast past the cove | shore | tide | village rain, dusk | Tide leviathan, walking form (new art) |
| 1 | **Willow falls**: woods and falls | forest | grove | village rain | The Si'lat (raid art) |
| 2 | **Ember springs**: ash crags and lava | volcanic | ember | steam | The Ifrit (after its redesign) |
| 2 | **Stormwatch tarn**: moor, ruined watchtowers | meadow + ruins | spark | rain often, mist, lightning | The Marid (raid art) |
| 3 | **Crystal grotto**: deep caves | cave | stone | always dark, crystal light, drips | Geode warden (new art) |
| 3 | **Mistmere**: fog marsh, standing stones | night | dusk | heavy fog, blue caps glow | The Nasnas (raid art) |
| 4 | **The Sunken dungeon**: under the old road | dungeon | mixed | dark, braziers | The Mumbler (existing art) |
| 4 | **The Old fort**: the Collector's outpost | fortress | mixed | dusk, torches | Static (existing art) |
| 4 | **The Echo mines**: collapsed tunnels with rails | cave + dungeon mix (new theme) | stone, ember | dark, lanterns | Blank Page (existing art) |
| Final | **The Archive**: the Word Collector's hall of jars | new theme | all | purple dark | **The Word Collector** (decision 8) |
| Hidden | **The Quiet Market**: a Muffle caravan in the fog (clock stops) | village, small | none | lanterns | none |
| Hidden | **The Lost Steps**: the North Road's lost stairs (clock stops) | ruins + snow | dusk | wisps | none; a shrine to clean away a Fog-touched item |

- **Short run (the owner chose it, decision 4):** tier 1 → tier 2 → tier 3, then the Archive. The tier 4 places join a longer
  run or a loop.
- **Variety, like RoR2's map variants:**
  - Every area has a seed, so the layout, chests, the Waystone's place and the side rooms change each time.
  - Each area gets 2-3 variants: day or night, rain or none, and a "flooded" or "burnt" look.
  - Loop 2 brings night variants, as RoR2 does.
- **The fishing link:** the area you're in uses that pond's name and water, and its fish show in the water. A spot
  stays locked in Adventure until the pond is open in fishing (`open` in `PONDS`), so fishing progress opens Adventure
  areas without giving strength.

### 4.1 The two doors (owner: "choose one of two doors"; it needs a lore reason)
**Why there are doors.** The Waystones are old Muffle road-stones. Before the Forgetting, every road had a name, and
the stones *said* the names: that is how travellers found their way. The fog took the names, so the roads faded. When
your words wake a Waystone, it remembers **two** of its old roads. Two arches of light rise beside it, and each one
carries **the road's name, written as a word in the language you are learning**. The other roads stay asleep, waiting
for more words.

**What a door shows:**
- The place's name as a word to read. For example, the Ember springs door reads the word for "fire" in your language.
  Tap it for its meaning and to hear it, so choosing a road is itself a small piece of reading.
- The element sign of most foes there, and its weather (rain, steam, fog).
- A glimpse through the arch: the guardian's silhouette and how many chests the stone "remembers".

**More ideas (the owner chose all three, decision 12 C):**
- **A fogged door.** Once in a while, one of the two names is still under fog: you don't know where it goes, but the
  area behind it is richer (one more big chest, a harder guardian). This is Risk of Rain 2's risk-for-reward feeling.
- **A sealed third door.** At most once a run, a third arch stands sealed in purple fog. Three real cards open it, and
  it leads to a hidden place: the Quiet Market or the Lost Steps.
- **A Muffle wayfinder.** At each Waystone, a travelling Muffle (a road-singer whose songs the Forgetting took) hums
  the first notes of each road's old song: a hint about what's ahead. Songs Return lore: each road you walk gives
  them back a line.
- **Loops.** On "Go deeper", the doors' words are harder ones from your own cards, and they lead to the night versions.


### 4.2 Each area's own look and feel (owner, 2026-12-10: "I want each area to be quite visually distinct and have its own assets and feel")
**How Risk of Rain 2 does it.** Every environment has its own look and its own hazard or feature:
- geysers that lift you in Wetland Aspect;
- tar pots and pressure plates in Abandoned Aqueduct;
- nests that summon a boss in Siren's Call;
- heat lightning in Tenebrous Quagmire.

Each also draws foes from **its own small pool**, about 4-6 basic kinds (https://riskofrain2.wiki.gg/wiki/Environments,
https://riskofrain2.wiki.gg/wiki/Directors).

**Tamkeen's rule for every area:**
- **Ground:** 4-6 new ground tiles of its own, made with the same procedural recipes as the original grass, dirt and
  water (ART-STYLE.md), so they match.
- **Props:** 8-12 signature props.
- **Landmark:** one set-piece you remember it by.
- **Air:** ambient effects in the air.
- **Weather and light:** its own weather and colour of light (`lighting-ui.js lightMap` and `pondscenes.js` weather).
- **Hazard:** one area hazard that always warns before it acts.
- **Foes:** 3 local foes of its own (section 6.5).
- **Colours:** every colour from Resurrect 64. Each area leans on two or three ramps, so a screenshot tells you where
  you are.
- **Water:** areas that touch a fishing spot reuse its water colours and props from the pond rework.

| Area | Feel | Main colours (Resurrect 64 ramps) | New ground | Signature props | Landmark | In the air | Area hazard (warning, then effect) |
|---|---|---|---|---|---|---|---|
| **Lantern bay shore** | salt, lamps, dusk | teal, tan sand, lamp gold | wet sand, rock pool, shingle, kelp bed | mooring posts, net poles, lobster pots (pond rework), beached rowboats, lantern buoys, driftwood arches, sea-glass | the dark old lighthouse on its rock | spray, gull shadows, lamp glow | **The tide:** a ripple line runs up the beach 5 s ahead, then low ground floods into shallows (slow) for 30 s, about every 90 s |
| **Willow falls** | green, wet, loud | green, teal, white spray | mossy grass, roots, river stones, falls pool | willows, reeds, lily pads, plank footbridges, a water wheel, a fallen log bridge | the great falls with a cave behind (a secret) | spray, fireflies at dusk, a rainbow in the spray by day | **The current:** arrows on the water; river tiles push you downstream, and logs float past (dodge them) |
| **Ember springs** | ash and steam | ash greys, lava red to gold, the dark green-teal mineral water (owner's pond pick) | ash, cooled crust, coals, lava, mineral pool | crags, steam vents, charred shrubs, stone basin rims, obsidian | a lava fall pouring into the teal spring, steam where they meet | drifting embers, heat shimmer, steam columns | **Vents:** a hiss and a glow 1.5 s ahead, then a burst of steam (hurt and push), in a rhythm you can learn |
| **Stormwatch tarn** | wind and lightning | slate blue, heather olive, lightning yellow | heather, peat, slate shelf, tarn shallows | ruined watchtowers (pond rework), wind-bent pines, cairns, iron rods | the tallest watchtower with its lightning rod | slanting rain, mist, flashes | **Lightning:** marked spots crackle for 1.5 s, then strike; the iron rods draw strikes away from you |
| **Crystal grotto** | dark, glittering, cold | deep blue, violet, crystal cyan, pink geodes | cave floor, crystal floor, still pool, glow-moss | stalactites, geodes, crystal clusters (exist), glow-worm threads | a geode chamber as big as a house | drips, crystal glints | **Darkness:** you see in a circle of light round your creature; crystals light up when hit, and some light stays |
| **Mistmere** | fog, moon, marsh | violet (not the app's plum), moon white, blue caps | marsh, boardwalk, reed bed, black still water | broken arch, leaning standing stones, moon-white lilies, glowing blue caps (pond rework), sunken statues | a ring of standing stones (a secret) | rolling fog banks, wisps, moon glow | **Fog banks:** a wall of fog drifts across; inside it foes show only their eyes, and aim moments are shorter |
| **Sunken dungeon** | stone, chains, torchlight | cool greys, torch orange, moss green | flooded floor, drain grates, moss on stone | chains, cages, statues (exist), sluice gates, drowned candles | a flooded crypt hall with a sunken stair | torch flicker, drips, dust | **Axes and spikes** (exist) and **water gates** that open and shut with a clank 2 s ahead |
| **Old fort** | banners, walls, wind | warm stone, faded violet banners, iron | broken flagstones, rubble, scorched floor | the Collector's banners (violet, a jar sign), arrow slits, broken gate, siege cart, weapon racks (exist) | the keep with the Collector's banner on top | flags in the wind, ash | **Arrow slits:** a red line from a slit for 1 s, then bolts fly along it |
| **Echo mines** | rails and echoes | browns, ore copper and green, lantern gold | rails, timber floor, ore vein rock, rubble | mine carts, timber props, ore heaps, lanterns on hooks, a winch | the great shaft with a lift | dust motes, swinging lantern light | **Carts:** a bell rings and the rails glow 2 s ahead, then a cart runs the line; **falling rock** under cracked roof (a shadow grows first) |
| **The Archive** | ink and jars | ink black, violet jar-glow, parchment, wax red | ink-stained boards, parchment floor, ink pools | tall shelves (walls), ladders, book stacks, glowing word-jars, wax-sealed doors, giant quills | the Collector's reading hall of jars | floating letters, dust in jar-light | **Ink tide:** waves of ink roll across the floor (slow), with a dark line 2 s ahead; **toppling shelves** along a marked line |
| *The Quiet Market* (hidden) | lanterns in the fog, calm | lantern gold, soft violet | packed earth, rugs | caravan wagons, stalls (exist), Muffle traders | the caravan's lantern tree | slow wisps | none (the clock stops) |
| *The Lost Steps* (hidden) | snow, wind, old stone | snow white, cold blue, wisps | worn stone steps, snow (exists) | broken railings, carved milestones, a shrine | the view of where the fog came from | snowfall, wisps | none (the clock stops) |

**Sound.** Each area gets its own ambience, made in code like the reveal's sounds: waves and gulls; the falls'
roar; hissing vents; wind and thunder; drips and crystal chimes; frogs and an owl; chains and echo; flags; rail
clicks; page rustle. No sound files are needed.

---

## 5. Items

### 5.1 Tiers (names and colours from `loot.js TIERS`, so they match the rolls)
| Tier | RoR2 colour | Where it comes from | Share in a small chest |
|---|---|---|---|
| Common | white | small chests, foes now and then | 79% |
| Uncommon | green | small chests, big chests, word shrines | 20% |
| Legendary | red (shown in our Legendary gold) | big chests 20%, word-sealed vaults always | 1% |
| Guardian | yellow | the Waystone guardian (15% chance in place of its Uncommon) | n/a |
| Fog-touched | blue (lunar) | Fog altars only: strong, with a drawback | n/a |
| Echo | purple (void) | broken jars in tier 3 and later; **replaces** its partner item | n/a |

- **Colour.** Fog-touched items use the **violet ramp of Resurrect 64** (`905ea9`, `a884f3`), not the app's plum. Plum
  is kept for new words only (DESIGN.md).
- **No item marks a creature** as better or worse (no pet rankings). Items belong to the run, not to a creature.

### 5.2 Stacking rules, shown in plain words on each card
- **Adds up:** each copy adds the same (+6% attack, +6%, +6% ...).
- **Less each time:** each copy adds less and never reaches 100%: chance = 1 − 1 / (1 + k × copies).
- **Multiplies:** each copy multiplies (cooldowns × 0.85 per copy).

### 5.3 Starter list (46 items, plus Echo examples)
Stats are the battle's own: health, attack, defence, speed, move cooldowns, the heavy hold, aim moments and hint cards.
Every number below is a placeholder for simulation (section 12).

**Common (16)**
| # | Item | What it does | Stacks |
|---|---|---|---|
| 1 | Pebble charm | +6% attack | adds up |
| 2 | Thick hide | +8% health | adds up |
| 3 | Quick sandals | +7% walking speed | adds up |
| 4 | Lucky feather | 10% chance to dodge a hit | less each time (k 0.11) |
| 5 | Whetstone | the heavy hold fills 10% faster | less each time |
| 6 | Cooling leaf | move cooldowns × 0.94 | multiplies |
| 7 | Tinder pouch | 8% chance on hit to burn (3 s) | adds up to 100% |
| 8 | Tide shell | on swapping in, a shield of 10% health for 4 s | adds up |
| 9 | Moth jar | picking up letters heals 1% | adds up |
| 10 | Muffle scarf | the first hit after 6 s untouched does 15% less | less each time |
| 11 | Root boots | standing still 1 s: +10% defence (like Bustling Fungus) | adds up |
| 12 | Hint pouch | hint cards (they take away 2 wrong answers) turn up 25% more often | adds up |
| 13 | Ink drop | your hits mark the foe; marked foes take +5% | adds up |
| 14 | Trail map | shows one more chest or seal on the minimap | adds up |
| 15 | Kettle | after each won fight, heal 8% | adds up |
| 16 | Bright button | +5% chance a foe drops a Common item | less each time |

**Uncommon (11)**

(Steady hands, aim moments +0.3 s, was removed on 2026-12-12: the owner, "Steady hands, never offered on auto. If that's an item, just get rid of it." With the Auto aim switch it did nothing.)

| # | Item | What it does | Stacks |
|---|---|---|---|
| 17 | Echo bell | heavy attacks ring again 0.5 s later for 20% | adds up |
| 18 | Thorn vest | 15% of damage taken goes back to the foe | adds up |
| 19 | Second wind | when a creature faints, the next comes in with a 20% shield | adds up |
| 20 | Glyph chalk | each right battle answer fills a glyph; 5 glyphs make your next move a free heavy | fewer glyphs needed (5, 4, 3 ...) |
| 21 | Wanderer's lantern | +1 hint card at the start of every fight; picking one up heals 5% | adds up |
| 22 | Fog lantern | clears the fog wider round you; seals show what they hold | adds up |
| 23 | Hunter's horn | after a won fight, +25% speed and attack for 6 s | longer each copy |
| 24 | Spring water | healing ground heals double; burning ground hurts half | multiplies |
| 25 | Scavenger's bag | 10% chance a small chest holds two | less each time |
| 26 | Bargain ribbon | forges and carts cost 15% fewer letters | less each time |
| 27 | Static coil | hits arc to a second foe within reach (once packs exist, decision 6) | adds up |

**Legendary (8)**
| # | Item | What it does | Stacks |
|---|---|---|---|
| 28 | Phoenix plume | once an area, a fainted creature gets up at 40% | +1 use a copy |
| 29 | Storm crown | every 4th hit calls lightning for 150% | +100% a copy |
| 30 | Leviathan scale | +40% health; hits under 5% of your health do nothing | adds up |
| 31 | **Scholar's quill** | every real card you answer this run gives +2% to all stats (cap: 30 cards a run) | +2% a copy |
| 32 | Twin shadow | each move also fires a copy at 60% | +30% a copy |
| 33 | Ember heart | burning foes burn twice as fast | multiplies |
| 34 | Seed of ages | heal 1.5% a second in fights | +1% a copy |
| 35 | Moon halo | under 25% health, time slows for 2 s (once a fight) | longer each copy |

**Guardian items (6)**, one per area guardian:
| # | Item | Guardian | What it does |
|---|---|---|---|
| 36 | Si'lat thorn | Si'lat | every 8 s, a hit roots the foe for 1 s |
| 37 | Ifrit cinder | Ifrit | heavy attacks leave a patch of fire |
| 38 | Marid stopper | Marid | heavy hits stun briefly |
| 39 | Half shadow | Nasnas | after a dodge, unseen for 1.5 s |
| 40 | Leviathan wake | Tide leviathan | dashes leave a wave that pushes |
| 41 | Geode core | Geode warden | +20% defence; crystals throw shots back |

**Fog-touched (5)**: from a **Fog altar**. You answer one of *your own hardest words* (loot.js "boss words", missed on
4 days) as a real card. Right or wrong, you take the item: the price is studying the word, not getting it right.
| # | Item | Gift | Cost |
|---|---|---|---|
| 42 | Collector's jar | +50% attack | battle questions give 3 s, not 5 |
| 43 | Hollow bell | all healing ×2 | ground never heals you |
| 44 | Glass lantern | double damage | half health (like Shaped Glass) |
| 45 | Whispering map | the whole area is shown | chests cost 50% more |
| 46 | Hush stone | foes can't use their "other" move | nor can you |

**Echo (later phase)**: found in the Collector's broken jars. Taking one turns every copy of its partner into it:
- Echo of the pebble: +6% attack becomes "every 5th hit +60%".
- Echo of the feather: dodging becomes "a dodge returns the hit".
- Echo of the kettle: healing after fights becomes "heal 2% for each foe left in the area".

Aim for about 80 items by the last phase (about 25 / 25 / 15 / 9 / 6 / 6).

**Relics (equipment): the owner said yes (decision 10).** One at a time, with a cooldown, on one small extra button:
- Brazier flask: heal 30%.
- Storm bottle: lightning on the nearest foe.
- Fog bell: clears the fog and reveals the map.
- Muffle whistle: a Muffle drops a hint card.
- Hourglass: the fog clock slows for 20 s.
- Rope: walk out of a fight that's going badly.

---

## 6. Foes, chests, interactables and difficulty

### 6.1 The fog clock
- **The difficulty number:** `fog = (1 + minutes × 0.05 × level) × 1.15^areasCleared`.
  - Solo, `level` is Breeze 1, Rain 2 or Storm 3: RoR2's Drizzle, Rainstorm and Monsoon.
  - **Minutes count only while you walk or fight.** The clock stops for real cards, menus, chest reveals, the Quiet
    Market, and the 5 s battle question pause, which already freezes the action.
- **Foe strength:**
  - **Wild foes:** health and attack × (1 + 0.3 × (fog − 1)), shown as a level: `1 + (fog − 1) / 0.33`.
  - **Your creatures:** they use their own numbers (talents, well fed, known-word scale) **plus the run's items**.
- **The label** counts up across the top: Mist, Haze, Fog, Thick fog, Murk, Deep fog, The Forgetting.

### 6.2 Directors (laying out and spawning)
- **Area director**, when an area is made (seeded):
  - It spends "place points" on chests, shrines, seals, forges and altars: about 220 points for tier 1, rising per tier.
  - It puts the **Waystone** far from the start.
  - It turns secret rooms behind cracked walls into **fog rooms** (word seal, section 7).
- **Foe director**, while you play:
  - It earns points every second: `0.75 × (1 + 0.4 × fog)`.
  - It spends them on the area's own foes and the Collector's makings (section 6.5), and on **elite foes** at ×6
    cost.
  - Foes are their own kinds now, not the player's creatures. `wildTeam()` is used only for a rare "wild creature
    lost in the fog" that can be befriended after the run (an idea for later, not planned).
  - At most **8 foes awake on the map** at once, because of phone performance.

### 6.3 Elites ("Fog-crowned" foes)
- Elites only appear once the fog reaches "Fog" (RoR2: elites cost ×6).
- Each wears a coloured crown aura:
  - ember: leaves fire;
  - tide: slows;
  - spark: chains;
  - grove: heals its friends;
  - stone: reflects;
  - dusk: hides between hits.
- They drop more letters, and sometimes an item.

### 6.4 Chests and other things to use
| Thing | Cost | Gives |
|---|---|---|
| Satchel (small chest) | 25 letters × fog^1.25 **+ 1 real card** | 79% Common, 20% Uncommon, 1% Legendary |
| Big chest | 50 × fog^1.25 **+ 2 real cards** | 80% Uncommon, 20% Legendary |
| **Word-sealed vault** | **8 real cards** (no letters) | 1 Legendary; tier 2 and later |
| Muffle cart | 25 / 50 × fog^1.25 **+ 1 real card** | 3 items shown, you take one (the multishop) |
| **Word shrine** | **3 real cards** | choose 1 of 3 Uncommons |
| Brazier of challenge | free | the next guardian is twice as strong and drops twice as much (Shrine of the Mountain) |
| Muffle forge | one of your items | an item of the same tier that you can see (the printer) |
| Scrap pile | an item | scrap of its tier, used first by forges |
| Cauldron (camp only) | 3 Commons → 1 Uncommon; 5 Uncommons → 1 Legendary | |
| **Fog altar** | **1 real card from your hardest words** | 1 Fog-touched item |
| **Fog wall** over a secret room | **3 real cards** | the room behind it: a free satchel or relic |
| Chest found by a secret or puzzle (section 7.1) | **1 real card**, no letters (the puzzle was the price) | as its kind |
| Camp fire (between areas) | **optional 5 real cards** | the whole team healed |

- **Why chests take letters and a card (lore).** A chest is a Muffle traveller's chest that the fog sealed shut.
  The loose letters pay the lock, and the word you answer turns the key.
- **Letters left when you leave** become a small heal, the way RoR2 turns unspent gold into experience, so you spend
  before you go.
- **No Shrine of Chance**, because paying to maybe get nothing feels like gambling. No pay-to-continue, ever.


### 6.5 Common foes: who they are, and each one's signature attack (owner, 2026-12-10: "various common enemies that confirm to our lore, each should have its standard gimmick attack, look to risk of rain for inspiration")
**What Risk of Rain 2 teaches.** Each basic monster does **one** thing you learn to read: a warning, then the attack,
then a clear way out.
- The Stone Golem's laser tracks you for 3 s, and walls block it.
- The Bighorn Bison scrapes its hooves for 1.5 s, then charges, and is stunned if it hits a wall.
- The Jellyfish glows, then explodes.
- The Clay Apothecary marks a red circle 1.5 s before its mortar lands.

Each environment draws from its own small pool (about 4-6 basic kinds), so foes are part of a place's identity. Elites
are a layer on top of any monster (×6 cost), not new monsters. A rare "family event" fills a whole stage with one
family. (Each monster's page is linked below; the patterns: https://riskofrain2.wiki.gg/wiki/Directors,
https://riskofrain2.wiki.gg/wiki/Monsters, https://riskofrain2.wiki.gg/wiki/Family_Events.)

**The lore: two families** (the owner chose this, decision 14 A):
- **Fog-muddled locals.** Each area's own animals (and, in Muffle-built places, the nameless things of section 6.6), lost in the Forgetting: fog-glazed violet eyes and a wisp of fog
  on their backs. Beaten, the fog leaves them, their eyes clear, a few loose letters fall, and they run home. Nobody
  is killed.
- **The Collector's makings.** Servants the Word Collector **made out of stolen letters**: ink, paper, wax and glass
  jars. They walk in every area, and there are more of them as the fog thickens. Beaten, they **come apart into loose
  letters**, so they drop the most. This is the plain reason the currency exists.

They must never look like the player's creatures:
- no big friendly eyes;
- their own silhouettes;
- one sharp, readable shape each.

Art direction: "detailed, cool, a splash of cute", eerie rather than scary for locals, stranger for the makings.

**Rules for every signature attack:**
- **Warning before the attack.** Every attack warns 0.6-2 s ahead with a shape on the ground (the raids' danger zones:
  circles, lines, cones, rings with a gap, from `crowdbattle.js`) and a sound. Then it acts, and there is always a
  way out: step aside, get behind a wall, leave the circle, or hit it first.
- **One gimmick, plus a plain basic hit.**
- **Foe-only moves.** These moves live in their own table, as raid boss moves do, so no creature can ever learn,
  buy or be gifted them; a test checks it.
- **Warnings stay up while the shield is up.** Foes don't attack during real flashcards (section 7). A warning
  already on the ground stays where it is, but it can't hurt a shielded creature.

**The Collector's makings (every area, 6 kinds):**
| Foe | Role | Signature attack (warning → effect → way out) | Inspired by |
|---|---|---|---|
| **Inkling**: a blot of ink on four thin legs | swarm, melee | **Blot hop:** crouches 0.6 s, hops onto you, leaves an ink puddle that slows for 2 s. Step aside; don't fight in the ink | Beetle (https://riskofrain2.wiki.gg/wiki/Beetle) |
| **Page wisp**: a torn page folded into a floating bird | fragile, ranged | **Paper cuts:** its edges glow 1.2 s while it aims, then 3 paper darts in a narrow fan. Trees and walls block them | Lesser Wisp (https://riskofrain2.wiki.gg/wiki/Lesser_Wisp) |
| **Jar-keeper**: a walking glass jar, a trapped glow inside | tank | **Jar-light:** the lid rattles and a red line tracks you for 2 s, then the trapped light bursts along it. Break the line with a wall | Stone Golem (https://riskofrain2.wiki.gg/wiki/Stone_Golem) |
| **Hush moth**: a moth of grey dust | area denial | **Hush dust:** a dust ball shows over its head for 2 s, then it's thrown; the cloud lasts 6 s, and inside it your cooldowns run at half speed. Leave the cloud | Mini Mushrum (https://riskofrain2.wiki.gg/wiki/Mini_Mushrum) |
| **Wax seal**: a blob of red sealing wax with a stamp face | splitter | **Stamp:** a red ring under you for 1 s, then a stamp. Beaten, it splits into 2 small seals, then 4 drips | Gup (https://riskofrain2.wiki.gg/wiki/Gup) |
| **Quill knight**: a tall quill with ink-stained plates (tier 3 and later) | elite-like bruiser | **Inkline:** plunges its nib; a line of ink spikes races toward you along the ground. Step sideways | Beetle Guard's Sunder (https://riskofrain2.wiki.gg/wiki/Beetle_Guard) |

**Local foes (3 an area):**
| Area | Foe | Role | Signature attack (warning → effect → way out) | Inspired by |
|---|---|---|---|---|
| Lantern bay shore | **Lampshell**: a crab wearing a broken lantern glass | burrowed mortar | buries in the sand; lobs barnacle balls whose landing rings show 1.5 s ahead. Keep moving, or rush it | Hermit Crab (https://riskofrain2.wiki.gg/wiki/Hermit_Crab) |
| Lantern bay shore | **Tide jelly**: a jellyfish drifting over the sand | floating exploder | drifts close, glows brighter for 1 s, then pulses a water ring. Step out of the ring, or beat it first | Jellyfish (https://riskofrain2.wiki.gg/wiki/Jellyfish) |
| Lantern bay shore | **Fog gull** | flier | circles high; its shadow marks a line on the ground, then it dives along it. Step off the line | Alloy Vulture (https://riskofrain2.wiki.gg/wiki/Alloy_Vulture) |
| Willow falls | **Thornhog**: a hedgehog of brambles | charger | scrapes and lowers its head for 1.2 s, rolls as a thorn ball in a straight line; dizzy for 2 s if it hits a tree. Sidestep, then hit it | Bighorn Bison (https://riskofrain2.wiki.gg/wiki/Bighorn_Bison) |
| Willow falls | **Puffcap**: a walking mushroom | healer | plants itself and grows a ring of moss that heals the foes in it. Beat it first | Mini Mushrum's healing ring (https://riskofrain2.wiki.gg/wiki/Mini_Mushrum) |
| Willow falls | **Lily leaper**: a frog with a lily-pad hat | leaper | croaks for 0.8 s; a splash mark appears where it will land, then it leaps. Leave the mark | Lynx Berserker (https://riskofrain2.wiki.gg/wiki/Lynx_Berserker) |
| Ember springs | **Cinder newt** | spitter | its throat glows for 0.6 s, then a slow fireball. Strafe | Lemurian (https://riskofrain2.wiki.gg/wiki/Lemurian) |
| Ember springs | **Ember tick** | kamikaze | swells and flashes, leaps and pops into a small fire patch, costing itself half its health. Dodge the landing | Larva (https://riskofrain2.wiki.gg/wiki/Larva) |
| Ember springs | **Vent toad** | ambusher | the ground shimmers in a ring under you for 1 s, then it bursts up from below; it also lobs lava blobs that burn the ground. Keep moving | Scorch Worm (https://riskofrain2.wiki.gg/wiki/Scorch_Worm) |
| Stormwatch tarn | **Static sprite** | ranged, slippery | sparks over its head for 1 s, then a slow homing ball you can't shoot down; when hit, it blinks away. Outrun the ball | Child (https://riskofrain2.wiki.gg/wiki/Child) |
| Stormwatch tarn | **Storm ram** | ring wave | rears up for 1 s, then a ring of lightning rolls outward with one gap. Run through the gap | the raids' ring wave with a gap |
| Stormwatch tarn | **Tower rook** | perched flier | clangs; three lightning marks appear and drop one by one on where you are. Keep moving | Brass Contraption (https://riskofrain2.wiki.gg/wiki/Brass_Contraption) |
| Crystal grotto | **Geode beetle** | armoured | curls up: hits from the front bounce off, then it uncurls into a roll. Hit it from the side or as it uncurls | Beetle Guard's armour (https://riskofrain2.wiki.gg/wiki/Beetle_Guard) |
| Crystal grotto | **Glow bat** | erratic flier | flits about at random; a quick shriek cone (0.4 s warning) pushes you back. Read its glow | Blind Pest (https://riskofrain2.wiki.gg/wiki/Blind_Pest) |
| Crystal grotto | **Crystal lurker** | wall turret | grows out of a cave wall; shrinks for 1 s, then fires a homing crystal shard. Hide behind rock | Void Barnacle (https://riskofrain2.wiki.gg/wiki/Void_Barnacle) |
| Mistmere | **Lure wisp** | blinker | blinks toward you in a zig-zag, leaving fading afterimages, then a double slash. Listen for the chime, then move | Imp (https://riskofrain2.wiki.gg/wiki/Imp) |
| Mistmere | **Bog maw** | sleeping turret | sleeps under the marsh as a ring of bubbles until you're close, then rises, charges 1 s and spits. Go round, or wake it on purpose | Alpha Construct (https://riskofrain2.wiki.gg/wiki/Alpha_Construct) |
| Mistmere | **Moon moth** | slow heavy flier | charges an orb in each wing for 2 s; each bursts in a wide circle. Get out of both | Greater Wisp (https://riskofrain2.wiki.gg/wiki/Greater_Wisp) |
| Sunken dungeon | **Empty helm**: armour with only fog inside | sweeper | winds up for 1 s, then sweeps its chain round in a circle with a gap. Step into the gap | Clay Templar's wind-up (https://riskofrain2.wiki.gg/wiki/Clay_Templar) |
| Sunken dungeon | **Grate rats** | pack biters | dart out of drains in twos and threes with quick short lunges. Keep them in front of you | Blind Vermin (https://riskofrain2.wiki.gg/wiki/Blind_Vermin) |
| Sunken dungeon | **Gargoyle** | stone ambusher | still as a statue, then leaps toward you and slams (a shadow grows for 1 s). Leave the shadow | Parent (https://riskofrain2.wiki.gg/wiki/Parent) |
| Old fort | **Banner bearer** | support | plants a Collector's banner; foes in its ring take less damage. Knock the banner down first | Mending elites (https://riskofrain2.wiki.gg/wiki/Monsters) |
| Old fort | **Crossbow scarecrow** | turret | a red line from its bow for 1 s, then a bolt along it. Step off the line | the Stone Golem's line warning |
| Old fort | **Shield guard** | blocker | its shield blocks from the front; a bash pushes you back. Circle round it | Beetle Guard (https://riskofrain2.wiki.gg/wiki/Beetle_Guard) |
| Echo mines | **Echo bat** | copycat (Tamkeen's own idea) | hangs upside down and **repeats your last move back at you** 1 s later, shown first as a faint copy. Don't stand where you just attacked | none (new) |
| Echo mines | **Cave grub** | bomb layer | lays a line of rock bombs that pop 1 s later; beaten, it rumbles for 2 s and dust falls in a wide circle. Run | Void Reaver (https://riskofrain2.wiki.gg/wiki/Void_Reaver) |
| Echo mines | **Ore slinger** | mortar | slams the ground; a red circle marks a falling rock 1.5 s later. Leave the circle | Clay Apothecary (https://riskofrain2.wiki.gg/wiki/Clay_Apothecary) |
| The Archive | **Index mites** | swarm | tiny letter-shaped mites in crowds; each nips and runs. Keep moving | Gip (https://riskofrain2.wiki.gg/wiki/Gup) |
| The Archive | **Shelf golem** | heavy | charges 3 s, then fires a wavy line of ink balls. Read the wave and step through | Lunar Chimera (Golem) (https://riskofrain2.wiki.gg/wiki/Lunar_Chimera_(Golem)) |

Links are to the Risk of Rain 2 wiki.

**Total: 6 makings + 29 locals = 35 kinds** (the owner chose this, decision 15 A). They're built area by area, so phase 1 needs only 5:
Inkling, Page wisp, Thornhog, Puffcap and Lily leaper.

**Mixing.** Each area's foe director draws from its 3 locals plus the makings: early on mostly locals, and more
makings as the fog thickens. Rarely, a **fog bank** (RoR2's family event): one line at the start of an area ("The ink
runs thick here...") and that area fills with one family only, for example an Inkling swarm.

**Elites** (section 6.3) crown any of these, so 35 kinds × 6 crowns gives lots of variety from little art.

**Guardians** (Waystone bosses) stay as in section 4. They're bigger, with 3-4 attacks, like the raid bosses.

### 6.6 Every foe's story, and how its area is built around it (owner, 2026-12-10, with 14 A and 15 A: "There should be legitmte lore behind each one and they should interact with the enbionrment in different ways and the envionrment should be built around them in some way")
**The rule that ties it to the lore.** The Forgetting is the Word Collector's purple fog, and it takes **words**.
- **An animal that loses its words forgets its ways.** It loses its calls, its paths and what it used to do for the
  Muffles, and turns on anyone who comes near. When the fog leaves it, it remembers, and goes back to what it did.
- **In places the Muffles built** (dungeon, fort, mines), the fog has also crept into the **things left behind**.
  An object whose name is taken forgets what it was for and wanders: an empty helm, a straw dummy. These are the
  "nameless things" (decision 16).
- **The Collector's makings** are not muddled at all. He built them out of the letters he stole, to carry the fog and
  guard what he took. Beaten, they come apart into loose letters.
- **Nobody dies.** Locals shake off the fog and leave. Nameless things fall still. Makings burst into letters.

**How each foe meets its area.** Every foe gets three things:
- **Uses its ground:** how it uses or changes the ground while you fight it.
- **Built around it:** what in its area is there because of it, so the area makes sense with it in it. These are part
  of the area's 8-12 props in section 4.2; no new kind of asset.
- **When beaten:** what changes in the area for the rest of your visit. The changes are small and readable, and always
  help you.

Each area's three locals belong together: one area, one story.

**The Collector's makings (in every area)**
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Inkling** | The first thing the Collector ever made: a drop of the ink he writes his lists in, given legs. Inklings run ahead of the fog and mark where it will go next | leaves ink puddles that slow you; they soak into the ground and stay | **ink trails**: dark drips across every area, leading to the Collector's caches (a satchel at the end of each long trail) | its puddles dry up |
| **Page wisp** | A page torn from a Muffle storybook, folded into a bird by the fog. It still has a few faded letters on its wings | its darts pin leaves and pages to tree trunks | **paper nests** in trees and rafters: rustling bundles of folded pages. A nest you shake down drops letters | the page unfolds and floats down, blank |
| **Jar-keeper** | A walking glass jar holding a stolen word as a trapped glow. It carries the word back to the Archive, slowly | the trapped light scorches a line on the ground wherever it fires | **jar cairns**: piles of empty jars where keepers rest. They are the **vault chests** (8 cards), because the Collector stores what he takes there | the jar cracks, the glow fades out as loose letters (a word can't wake this way: only real learning wakes words) |
| **Hush moth** | Grey moths bred on the dust of forgotten things. Where they settle, writing fades | its dust settles on **signs and the door-arches**, blanking the names | **blank signposts** along the paths; the **door hidden in fog** (decision 12) is a door the moths have covered | the dust blows off: nearby signs and arch names come back |
| **Wax seal** | Red sealing wax with a stamp face: the Collector's seal of ownership, walking about to claim things | stamps a mark on the ground; anything it stamps is "his" | **wax-sealed chests and doors** everywhere. The **sealed third door** (decision 12) is sealed by seals | it melts into a puddle, and one sealed thing near it opens for free |
| **Quill knight** | A great quill the Collector writes with, set on legs and plated in ink. It writes the fog's borders (tier 3 on) | its inkline writes a line of spikes into the ground | **ink-written lines** across paths: dark "keep out" lines that block shortcuts | the lines it wrote fade, opening a shortcut |

**Lantern bay shore: the lighthouse that forgot its light**
The fog took the word for *light*, and the old lighthouse went dark. Everything on the shore has lost its way home
since.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Lampshell** | Hermit crabs that wear the lighthouse's broken lantern glasses as shells. They used to carry the lamp-oil glow down to the boats at night | burrows into the wet sand and pops up elsewhere; the barnacle balls it lobs stick to rocks | **broken lanterns and glass** scattered along the beach (shed shells); **sand mounds** where a crab is buried: dig one for a small find | its glass glows again for a moment and lights the sand around it |
| **Tide jelly** | Jellyfish that rode the tide in to rest under the lighthouse's beam. With no beam, they drift up the beach looking for it | comes in **with the tide** (the area hazard); its pulse rings splash the sand into shallows | **rock pools** where the jellies rest at low tide, glowing faintly | it slips back into a rock pool and the pool lights up, showing what's at the bottom |
| **Fog gull** | Gulls that called the harbour's names from the mooring posts so the boats knew where to land. Their calls are gone | perches on mooring posts and net poles; its dives knock nets and buoys loose | **gull nests** crowning the dark lighthouse and the posts; a big nest is a satchel | it lands on a post and cries one clear call: the nearest lantern buoy lights |

**Willow falls: the garden nobody tends**
The falls were the Muffles' garden: hedgehogs kept the roots, mushrooms kept the moss, frogs sang the falls' name at
dusk. The fog stopped the song, and the garden is growing wild.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Thornhog** | Hedgehogs that kept the willows' roots clear. Muddled, they curl up and roll, growing brambles as they go | **brambles grow along its rolling path**; when it rams a tree, fruit and seeds drop | **bramble hedges and tunnels** (its old trails), some hiding secret paths | it uncurls and trundles off; the brambles it grew wither, opening the path |
| **Puffcap** | Walking mushrooms that grow where the falls' spray lands. They kept the moss soft for travellers | plants itself and grows a **ring of moss** that heals foes | **moss rings** (fairy rings) in the mossy grass, and mushroom clusters by the spray | its moss ring stays, and now heals **you** when you stand in it |
| **Lily leaper** | Frogs that sang the falls' name every dusk. With the name gone, they only croak and jump | **leaps from lily pad to lily pad**; each landing tips the pads and rocks the plank footbridges | **lily pads** across the river (its stepping stones); the plank bridges were built where frogs gathered | its pads stay put: you can cross the river on them |

**Ember springs: the fires that lost their rhythm**
The springs used to keep time: the vents breathed slowly, the newts cooled the lava, the ticks kept the coals warm.
The fog broke the rhythm.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Cinder newt** | Newts that bathe in lava, then cool off in the teal spring. They paved the springs by sitting in the lava until it set | its fireballs **scorch shrubs**; it cools off in the teal pools between attacks | **cooled crust paths** across the lava (newt-made); **charred shrubs** where they've fired | it slips into the spring and a hiss of steam cools the lava nearest it into a new path |
| **Ember tick** | Little ticks that hatch in coal beds and keep the coals warm. Muddled, they burst | each pop leaves **a patch of fire that becomes coals** | **coal beds** (their nests) in the ash fields | the last tick in a bed leaves the coals cold, safe to cross |
| **Vent toad** | Great toads that live inside the steam vents. **The vents breathe because the toads breathe**, so the area hazard is their breathing | bursts up from under you; lobs lava blobs that burn the ground | **steam vents** with a rhythm you can learn, which is the toads breathing | its vent falls quiet for the rest of the visit |

**Stormwatch tarn: the watch with no one to call it**
Muffle watchmen used to stand in the towers and call the storms by name, so the lightning knew where to strike. The
watchmen are long gone, and the fog took the names.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Static sprite** | Sparks born when lightning strikes the watchmen's iron rods, playful and quick | blinks between **iron rods**; when lightning hits a rod a new sprite can appear | **iron rods** across the moor (the area hazard's helpers) | it fizzles into the nearest rod, and that rod draws the next strike away from you |
| **Storm ram** | Rams that graze the heather on the high ground and butt the thunder back into the sky | its ring wave **flattens the heather in circles** | **flattened heather rings** across the moor where rams have reared | it bounds away up the slope; its ring of heather stands up again as cover |
| **Tower rook** | Rooks that rang the watchtowers' bells to warn of storms. Their clang is a bell-ring now aimed at you | perches on the towers; its clang **calls lightning** onto the marks | **bells in the ruined watchtowers**; rook nests in the stonework | it rings its bell once more, properly: lightning stops striking for a little while |

**Crystal grotto: the dark under the hill**
The grotto glitters because of what lives in it: beetles grow the geodes, bats carry the light, and some of the
crystals are alive.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Geode beetle** | Beetles that eat crystal and grow geodes in their shells. They shed them like old coats | curls up against walls and **rolls into crystal clusters, cracking them** | **geodes** (shed shells) everywhere, including the house-sized geode chamber: the shell of a beetle long gone | it leaves its shell behind: crack it for letters |
| **Glow bat** | Bats that eat glow-worm threads and carry the light in their wings. They lit the grotto for the Muffle miners | in the **darkness** hazard it is a moving light, and lights crystals as it passes | **glow-worm threads** hanging from the roof (their food) | it flies up and hangs as a lantern: a pool of light stays there |
| **Crystal lurker** | Crystals that are secretly alive, creeping along the walls an inch a year. Some clusters you pass are lurkers asleep | grows out of walls and fires shards from them | **crystal clusters on the walls**: most are just crystal, some are lurkers | it falls still and becomes an ordinary cluster that lights when hit |

**Mistmere: the marsh where the wisps lost their places**
Wisps hang over locked places (the canon). In Mistmere the fog is so thick that wisps have lost the places they guard,
and the marsh's sleepers and moths have gathered around the confusion.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Lure wisp** | A wisp that has forgotten which locked place it was guarding, and lures you about trying to find it | blinks through the **fog banks**, leaving afterimages | **the ring of standing stones**: the locked place the wisps lost (a secret) | it drifts back to its place: a secret nearby shows itself |
| **Bog maw** | A huge old marsh pike that sleeps under the black water. The Muffles built their boardwalks around its sleeping spots | sleeps as **a ring of bubbles**; when it rises, the boardwalk planks beside it tip | **boardwalks that bend around bubbling patches**, where it sleeps | it sinks back to sleep; its bubbles stop and you can cross its water |
| **Moon moth** | Moths that pollinate the moon-white lilies at night. Where they gather, fog gathers too | its orbs burst on lilies and lily beds glow; it **pulls fog banks** after it | **moon-white lilies** that glow where moths have been | the fog around it thins, and the lilies stay lit |

**Sunken dungeon: why the crypt is flooded** (decision 16 covers the nameless things)
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Empty helm** *(nameless thing)* | The armour of the crypt's old guard. The fog took the word for *guard* and filled the armour instead. It walks the same round it always walked | its chain sweep **knocks over candles and scatters bones** | **chains** along its round; drowned candles; worn footprints in the stone where it always paces | it falls into a heap of armour; its round is quiet |
| **Grate rats** | Rats living in the drains. They gnaw the grates, so the **water gates** open and shut at random | dart in and out of **drain grates** | **drain grates and sluice gates** along the floor, rusted by their gnawing | the rats scatter, and their nearest water gate stays open |
| **Gargoyle** *(nameless thing)* | The dungeon's stone drain-spouts, woken by the fog. They forgot they were spouts, so the water pours inside: **this is why the dungeon is flooded** | leaps down and slams, splashing the flooded floor | **gargoyle spouts** on every wall pouring water in; the deeper floods are under them | it turns back into a spout and stops pouring: the water near it drains |

**Old fort: the Collector's stronghold**
The Muffles' old fort is the one place the Collector has taken outright. His violet banners fly from it.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Banner bearer** | Magpies, who love anything that glints. The Collector's banners are stitched with stolen letters that glint, so the muddled magpies carry them everywhere | **plants banners** whose ring shields its friends | **the Collector's banners** all over the fort, and magpie hoards of glinting letters | it drops its banner and flies off; the banner falls and its letters scatter (a hoard to pick up) |
| **Crossbow scarecrow** *(nameless thing)* | The fort's old straw practice dummies. The fog took the word for *practice*, so they shoot back | fires along the **arrow slits'** lines | **arrow slits** and the old practice yard with its straw targets | it slumps, and the arrow slit it stood at goes quiet |
| **Shield guard** | Tortoises that took the fort's dropped shields as shells, like the shore's lantern crabs. Their front is all shield | blocks paths; **pushes crates and barrels** when it bashes | **dropped shields** around the fort, and barricades the tortoises have shoved together | it pulls into its shield; you can push it aside like a crate |

**Echo mines: the mines that echo the wrong thing**
The mines used to echo the miners' words back to them, which is how they found their way in the dark. With the words
gone, the mines echo only movements.
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Echo bat** | Bats that learned the miners' words from the echoes and repeated them, guiding miners home. With no words to echo, they copy your moves | hangs from **timber props** and repeats your last move | **timber props** with bats hanging in rows; old chalk arrows the miners drew | it flies home and the old chalk arrows near it glow, pointing the way |
| **Cave grub** | Huge grubs that dug the mines' first tunnels; the miners followed them. Their tunnels run above the mine, so **the roof is cracked where they dig** | lays rock bombs; when beaten it rumbles and the roof drops dust | **cracked roof** (the falling-rock hazard) over their tunnels, and holes in the walls | it burrows away, and the cracked roof above it settles |
| **Ore slinger** | Moles who collect ore in heaps like treasure. Muddled, they throw it | hurls rocks from its **ore heaps**, which shrink as it throws | **ore heaps** (its stashes) beside the rails | it burrows into its heap; what's left of the heap is yours (letters) |

**The Archive: the Collector's own house**
| Foe | Who it is | Uses its ground | Built around it | When beaten |
|---|---|---|---|---|
| **Index mites** | Crumbs of letters that fell off as the Collector filed his jars, come to life. They nibble the shelves' labels | nibble **page labels and shelf names** | **half-eaten labels** on every shelf and drawer, ink crumbs on the floor | each puff of mites leaves a few loose letters behind |
| **Shelf golem** | One of the Archive's own shelves, stood up to guard its jars. Its "ink balls" are spilt ink pots | **topples books and ink** in a wave (the area's toppling-shelf hazard comes from these) | **gaps in the shelf walls** where golems stood up and walked off | it sits back down as a shelf; its jars are safe to open |

**Where you read the lore.** Nowhere in words (decision 17 C): no Field journal and no first-meeting line. The places tell it: what is built around each foe, and what changes when it is beaten, must be clear from the art alone. The table above is for the people making the art, never shown in the game.

**The plan's rules still hold:**
- **Words.** No foe ever holds or wakes a word. Words wake only by real learning.
- **Muffles.** No Muffle is ever a foe.
- **The Word Collector.** He stays offstage until the Archive (decision 8).

---

## 7. Real counted flashcards: where they gate or power the run

This is how the player still learns. It is the heart of the plan.

1. **Waystones (the exit). This is the required part.**
   - Each area's exit wakes only after you answer **5 real cards** there, every time (the owner's pick).
   - The cards come from **the real Vocab queue**, docked under the game the way the pond and the farm do it
     (`dockReview`). They are FSRS-graded, sent to `/reviews`, earn XP and roll for glow, exactly like the Vocab tab.
   - Then the guardian comes.
   - Chests ask for cards too (the owner, 2026-12-10): **1 for a satchel or a cart, 2 for a big chest**.
   - A short run therefore asks for about **20 Waystone cards + 15-20 chest cards**, so about 35-40, plus the optional
     ones below. At about 7 s a card, that's about 5 minutes of real study in a 20-minute run. The clock stops for
     it, so it never costs the run anything. Tune the counts once it's playable: if chests feel slow, a satchel's card
     can become "1 card per 2 satchels".
2. **Optional places that pay for more cards:**
   - word shrines (3 cards);
   - sealed vaults (8);
   - fog walls (3);
   - the camp fire (5);
   - the Fog altar (1 hard word).
   - About **50-70 cards** for a player who opens everything.
3. **Scholar's quill** (Legendary) and its Common partner "Ink-stained page" (+1% to all stats per card, later phase)
   make cards **power** the run, not only open it.
4. **Battle questions stay as they are today.** Each move asks a word, and right answers fire. They are the game's own
   word practice (`rules.answerQuestion`, not FSRS), so battling is unchanged, as the owner asked.

### The energy shield (owner, 2026-12-10: "players creatures [are] invincible while answering flashcards")
- The moment the reviewer opens, an **energy shield** rises round your creature: a shimmering bubble in the
  Remembered teal of Resurrect 64 (`0eaf9b`, `30e1b9`, `8ff8e2`), with the Muffles' glyphs circling slowly in its rim.
  It holds while you answer, and **nothing can hurt you**: hits, ground damage, spikes and swinging axes all bounce off
  it with a ripple.
- Foes stop and circle at a short distance. In co-op (section 7.2) they turn to other players.
- When you finish, the shield fades with a 1 s pop. For that second foes can't hit you either, so you're never hit the
  instant you close the cards.
- Solo, the fog clock stops while the shield is up. In co-op the clock stops only while *everyone* is answering,
  because a shared clock can't stop for one player.
- Battle questions on move presses stay exactly as today. The shield is for real flashcards only.
- Art: rise (3 frames), loop (6 frames), pop (3 frames), sized for the 88 px creature frame, plus a ripple when hit.
  Reduce motion shows it still.

### After each area: switch your words (owner, 2026-12-10)
After the guardian falls, before the doors, one line asks **"Switch your words?"** with the games' own word picker
(`battle-ui.js openWordChoice`: newest 100, all-time, due, or folders; the same box the pond and the farm use). What
you pick sets the battle questions and puzzle words for the next area, and the practice cards when nothing is due.
**To check in phase 2:** whether real due cards can be limited to the chosen folders, or always come from the whole
queue as they do under the pond today.

### The rules that keep it honest and fair
- **A card counts when answered, right or wrong.** Seals and Waystones fill on *answers*, never on "Remembered". The
  flashcards are self-graded, so paying for "Remembered" would teach players to lie and break their own schedule.
  Spot checks (`spotcheck.js`) still run every ~6th card.
- **Too-fast answers don't count:** under 1 s, the same rule as card rolls (`FAST_MS_BY.cards`).
- **The clock stops** while the reviewer is open. Answering cards never costs you anything in the run.
- **Order:** due cards first, then your own new cards (up to your daily new-card setting). If nothing is waiting:
  decision 3. Never add course words on their own (the owner rejected auto-refill).
- **Hardest words first at the Fog altar:** boss words, else the card you miss most.
- **Cards keep paying what they pay today:** glow, XP and rolls, never coins (loot.js rule: cards pay glow, battles pay
  coins).

### 7.1 Secrets, hidden places and puzzles (owner, 2026-12-10: "secret entrances, caves, systems ... things that hold chests inside of them")
The area director lays out **1-3 secrets an area** (more in later tiers). None are marked on the map until found,
though the Trail map and Fog lantern items help.

**Hidden ways in:**
- Cracked walls: they already exist in battle maps (`cracked_wall`, `opens`, the `secrets` list) and open with a tap.
- A waterfall you can walk behind (Willow falls).
- A hollow tree (woods).
- A loose grate (dungeon).
- A collapsed shaft (mines).
- A sunken stair that shows at low tide (Lantern bay).
- A ring of standing stones that hums (Mistmere).
- A lava tube that cools when you answer (Ember springs).

**Hidden places:** a door leads to a **small side map** (about 30 × 20 tiles, made by `generateMap` in the cave or
dungeon theme) with 1-3 chests, sometimes an elite guarding them. The clock keeps running there, because it's play.

**Systems:** a few linked secrets that open one big prize:
- **Old Muffle tunnels:** three entrances across the map. Open all three, and the middle hoard room opens.
- **Lantern chain:** four dark lanterns spread over the area. Light each one with a real card, and the vault at the
  centre opens.
- **Tide gates** (Lantern bay): sluice wheels that drain a flooded cellar.

**Puzzles that use your words** (they reuse what raids already have where possible):
| Puzzle | How it works | Words from |
|---|---|---|
| **Word stones** | 4 stones; stand at each and answer one card to light it; all lit opens the way (raid `crowdbattle.js` stones) | **real cards** |
| **Meaning floor** | a word is shown; four floor patches carry meanings; stand on the right one, 3 rounds (raid "find the meaning" patches) | game words |
| **Glyph door** | the door shows a word; touch the carved tile with its meaning or its card picture | game words |
| **Echo statue** | a statue says a word aloud; walk to the statue holding its meaning (only for words with sound) | game words |
| **Fog maze** | a corridor of fog; each card answered clears the next stretch | **real cards** |
| **Spell the lock** | step on letter tiles to spell a short word you're learning (alphabet languages only; meaning tiles for Chinese and Japanese; right to left for Arabic and Persian) | game words |
| **Plates and crates** | push a crate onto a plate: no words, now and then, for a breather | none |

- Game-word puzzles give no reward for speed, and a wrong step only means trying again: no damage, no lost item.
- Real-card puzzles follow the card rules below (any honest answer counts).
- **Inside:** chests (1 real card, no letters), a relic, a Fog altar, or the sealed door to the Quiet Market.
- Art for secrets is in section 9.

### 7.2 Playing together (owner, 2026-12-10: "your friends and or guild can join")
(Shelved by the owner, 2026-12-13: "raids will be the multiplayer thing"; Adventure stays solo. The plan written that day, game/ADVENTURE-COOP-PLAN.md, is kept as a record.)
- **Who.** Friends and guild-mates join a run as they join raids: one opens, the others join while it gathers. Size:
  **up to 4 players**, like Risk of Rain 2 (the owner chose it, decision 13).
- **How it's built.** The raid's own link (`partylive.js`): the opener's device runs the run, the others send their
  controls, and everything arriving is checked. The lobby is a small new SQL file, the next free number (v31 by the
  notes), modelled on `v23-raid-live.sql`:
  - friends and guild-mates only;
  - blocked players never meet;
  - under 16 / signed out have no online access;
  - a row added to CLAUDE.md's access table when it's built.
- **Fair shares.** Each player has their own team, items and letters. A chest gives its item to whoever opens it, and
  answers that player's card. The guardian drops one item per player. Each player answers their own 5 cards at a
  Waystone, so everyone studies, under their own shield. Difficulty rises with players: 1 + 0.3 for each extra player,
  as in Risk of Rain 2.
- **Falling.** A player whose three creatures all faint watches until the next Waystone, then comes back. The run
  ends only when everyone is down.
- **Limits.** The free Realtime plan allows about 100 messages a second for the whole app; a raid at 4 players uses
  about 5 pictures a second. Adventure maps hold more foes, so the picture must stay small (only what's near
  players). Measure before release.
- **Rewards.** Each player gets their own coins (same daily cap) and skins. Card rewards are each player's own.

---

## 8. Lore: the road to the Word Collector

**The whole story, every line, and where each lives in the code: `game/WORLD-BIBLE.md` section 12** (the Collector's
life and lines, each guardian's and area's story, why the doors exist, the door words, the camp, the Quiet Market,
the Lost Steps, the run's start, end and victory lines). Lines in the app's language are in `web/js/game/advlore.js`;
what Muffles say (camp, Quiet Market) in `muffle-script.js`; door words in `web/js/game/advwords.js`. The lantern girl's
name is **Lumi** (the owner, 2026-12-11), said by nobody until Lantern night.

The Muffles' own story already points here: the owner wants "an adventure campaign around him later" (HANDOFF "Lore:
The Forgetting"). Adventure is that campaign.

- **Why go.** The Word Collector didn't only fog the village. He walked the land afterwards, **bottling the sleeping
  words in jars**; Tuck's rumour "he keeps the words in jars" turns out true. The jars sit in his Archive, past the
  fog. Each run is a trip into the fog toward it.
- **The fog's foes.** Wild creatures in the fog are "fog-muddled": not evil, just lost. When you beat one, it shakes
  the fog off and runs home. No creature is "killed", which keeps the game cosy.
- **Loose letters** (the currency, decision 11). The Forgetting is thick with the letters it stole: the pieces of
  sleeping words. A fog-muddled creature carries some in its fur. When the fog leaves it, the letters fall loose and
  glow on the ground, small glyphs of the Muffles' script. Muffle locks were always worked with letters, so the
  letters open the fog-sealed chests, and the word you answer turns the key. They fade when the run ends: letters
  alone are not a word.
- **Waystones** are the old Muffle road-stones, word-stones like the Wellspring Glyph but small. The Collector put them
  to sleep. Words wake them, as words wake everything in this world: "every word you learn wakes one of ours". The
  rule stays true, because real learning is what wakes them.
- **Guardians** are the Collector's jar-keepers: the mythic spirits already drawn for raids (Si'lat, Ifrit, Marid,
  Nasnas) and new keepers for the tide and stone areas. **The Forgetting** itself (the raid boss) can drift through
  Mistmere as a mid-run danger.
- **Items** are things the Muffles lost or left behind in the fog: Tuck's kettle, the lantern girl's spare lantern, a
  fisher's tide shell. Their item-book entries carry one line of story each, written for all 18 languages.
- **The Word Collector** (decision 8: the owner chose the final boss).
  - You meet him at the end of the Archive and break his jars. He escapes each time ("Words always find their
    way home ... but I collect faster"), so the story can keep going.
  - Each run that reaches him frees a jar. A freed jar gives the village a new Muffle line, never strength.
  - Rule kept: a word only wakes in the learner by real learning. Jars are story, not a learning shortcut.
  - **The Collector's skins** (owner, 2026-12-10: "special skins can be won from beating the final boss (they must be
    very cool)"). Beating him wins a skin for a creature: cosmetic only, never sold, animated, the rarest-looking
    things in the game. First ideas, each drawn in Aseprite and shown to the owner before it's built:
    - **Inkbound:** a deep ink-black body; letters of the language you're learning drift off it like sparks.
    - **Jarlight:** glassy and see-through, with a captured glow pulsing slowly inside, like a freed word.
    - **Unwritten:** page-white, with gold glyph outlines that write themselves across the body and fade.
    - **Fogwalker:** violet mist trails every step, the eyes glow teal, and the fog parts round it.
    - **Collector's seal:** a wax-seal crest, the Archive's mark of a run won.
  - The first win gives a skin you choose. Later wins give one you don't have yet, then colour variants. They work
    like today's feat colourings (`forms.js`), so they show everywhere a creature is drawn, friends' screens
    included. No rank or "better" mark comes with them.
- **New Muffle lines:**
  - about 20 for the village ("You went past the Waystones?");
  - one intro line per area;
  - guardian lines;
  - all in `game/muffle-lines.txt`, through the usual sync, in 18 languages.

---

## 9. Assets (rough counts)

All pixel art goes through Aseprite (MCP) on Resurrect 64, following ART-STYLE.md: matching the ground tiles, organic
shapes, no doubles.

| Group | What | Rough count |
|---|---|---|
| Areas (owner: each its own look) | per area: 4-6 new ground tiles (procedural recipes, ART-STYLE.md), 8-12 signature props, 1 landmark, 2-3 ambient effects, the hazard's art (tide line, vents, lightning marks, fog bank, ink tide, carts...) × 10 areas; the existing themes give the base | ~50 tiles, ~100 props, 10 landmarks, ~30 FX strips |
| Waystone | dormant, waking (4 frames), lit (4 frames), beam | 1 prop, ~10 frames |
| Chests | satchel, big chest, sealed vault, Muffle cart (each closed, opening 3 frames, open) | 4 × ~5 frames |
| Shrines and places | word shrine, brazier of challenge, Muffle forge, scrap pile, cauldron, fog altar, fog wall (uses fog_wisps), camp fire, doors (2 kinds), portal | ~11 props, ~40 frames |
| Item icons | 46 at 16 × 16 (+ a 32 × 32 picture for the item card) | ~93 |
| Relic icons | 6 | 6 (+6 big) |
| Tier frames, loose-letter icon, fog-clock icon | UI pieces | ~10 |
| Elite crowns | 6 element auras × 4 frames | 24 frames |
| **Energy shield** | rise 3, loop 6, pop 3 frames at the 88 px creature frame, a hit ripple, a small icon | ~14 frames |
| **Loose letters** | the dropped glyph (6 shapes × 4 glow frames), the counter icon, the pick-up sparkle | ~30 frames |
| **Doors** | the arch of light (rise, idle, enter), the fogged door, the sealed third door, the word plate | ~20 frames |
| **Secrets and puzzles** | waterfall passage, hollow tree, grate, shaft, sunken stair, standing-stone ring, lava tube; word stones (reuse the raid's), meaning patches (reuse), glyph door + 4 tiles, echo statue, letter tiles, plate + crate, lanterns (dark, lit), sluice wheel | ~25 props, ~60 frames |
| **The Collector's skins** | 5 skins (each an animated colouring over every creature body) | 5 sets, the biggest art job after the bosses |
| Guardians | reuse Si'lat, Ifrit, Marid, Nasnas, Mumbler, Static, Blank Page; **new**: Tide leviathan (walking form), Geode warden, each idle / attack / hurt / down at 96 px | 2 new × 4 strips |
| The Word Collector | 128 px: idle, cast, hurt, flee, and jar-smash FX | ~5 strips |
| FX | letter drop, pickup, seal breaking, waystone beam, fog clearing, burn, shock, root, stun, echo ring | ~10 strips |
| **Common foes** | 35 kinds (section 6.5), each idle 4, move 4, warning 3, attack 4, hurt 2, leave/come apart 5 frames (about 22); small 32 px, medium 48 px, big 64 px; each with its warning shape and a fog-lifting or letters-bursting effect | ~770 frames |
| Screens | area HUD (clock, label, letters, item strip), item pickup card, Item book, door choice, run summary, camp | 6 screens (code, DESIGN.md) |
| Words | ~50 item names + descriptions + story lines, ~10 area names, ~40 Muffle lines, UI strings; 18 languages | ~600 strings |
| Sound | synthesised in code like reveal.js | 0 files |

About 1,500 frames in all, most of them foes (about 770) and area pieces. It's the biggest art job in Tamkeen so
far, which is why it's built area by area: each phase ships only the areas and foes it uses. Most is small (16 px icons); the big pieces are 3 bosses and 2 tile sets.

---

## 10. Technical plan

### Reused unchanged
- `generateMap` and the themes.
- `fighter()` / `fighters()` / `wildTeam()`.
- `newLiveBattle` movement, moves, questions, aiming and heavies.
- `dockReview` / `cardsWaiting`.
- `rollAnswer` / `reveal()`.
- The `pondscenes.js` looks and weather.
- The boss art.
- `artahead` prefetching.
- `merge.js` and `saveGame`.

### New files (pure logic kept apart from drawing, as elsewhere in the game)
| File | Job |
|---|---|
| `adventure.js` (pure) | The run's state: seed, area list, fog clock, letters, items, team health. Its rules (costs, drops, card counts) are numbers at the top. Also `cleanAdventure` for `rules.normalize` |
| `advitems.js` (pure) | `ITEMS` (tier, stacking, numbers) and `applyItems(fighter, items)` for stat items, plus the hook handlers (on hit, on hurt, on faint, on win) |
| `advmap.js` (pure) | Wraps `generateMap` and places the Waystone, chests, shrines, seals, fog walls and foe camps with the area director's points |
| `advdirector.js` (pure) | The foe director: points per second, spawn choice, elites, the cap of 8 |
| `advbattle.js` | The trick from `crowdbattle.js`, the other way round. One arena (the whole area). Your team's `newLiveBattle` fights a **stand-in**. When a foe comes close, its health and stats are copied into the stand-in, and copied back out when it leaves or falls. Foes that aren't engaged walk on the map as plain walkers. Later, packs = several stand-ins (decision 6) |
| `adventure-ui.js` | Drives `runLiveBattle` through `setup.net`, as `raidlive.js practiceNet` does. Draws the HUD, the props and the fog. Docks the reviewer for seals and Waystones |
| `advbook.js` + `advbook-ui.js` | The Item book: which items have been seen, best depth (no creature ranks); no foe stories (decision 17 C: no Field journal) |
| `advfoes.js` (pure) | `FOES` (family, area, size, stats, basic hit, signature attack, art) and their **foe-only moves** (kept out of `data.js` MOVES, like raid `BOSS_MOVES`; a test checks no creature can hold one). Warnings use the raids' zone shapes. A few new move behaviours: split on defeat, sleep-until-near, wall turret, healing ring, banner, front shield, echo of the player's last move |
| `advsecrets.js` (pure) | Secrets, side maps, systems and puzzle state; the puzzle rules (which use real cards, which use game words) |
| `advparty.js` | Co-op over `partylive.js` (as raids): lobby calls, the host's picture of the run, guests' controls, checks on everything arriving |

### Small, careful changes to existing files
- **`livebattle.js`:**
  - add an optional `hooks` option (onHit, onHurt, onFaint, onWin, cooldown and hold multipliers);
  - add a "no foe engaged" state, so you can walk with nothing to fight;
  - draw a foe as a single sprite strip at its own size: today the raid boss path (`drawBoss`, `livebattle-ui.js:1126`)
    does this for the foe side, and Adventure foes use the same path;
  - add a **shielded** flag: no damage from any source while it's on (the energy shield). This is like raids'
    "standing still in a question", but nothing lands.
  - Both default to "do nothing", so every other mode plays exactly as now.
  - Re-run `move-audit.mjs` and `gym-trials.mjs` to show nothing moved.
- **`livebattle-ui.js`:**
  - draw props from the Adventure layer;
  - add a small "end of fight" call for `net`. Today there is no `onEnd`; `net.finish` is used.
- **`rules.js`:**
  - `state.adventure = {run, book, best}` in `newState()`;
  - add it to `normalize`;
  - give it a `merge.js` rule: the newest run wins, and the Item book joins across devices.
- **`prototype.js`:** rows `adventure`, then `adventure_spots`, `adventure_deep`, `adventure_archive`, `adventure_party`, `adventure_packs`.

### Save and devices
- **The save stays small:** seed, area index, clock, letters, item counts and team health, a few hundred bytes. It
  lives in `game_state`, so it goes to Google Drive and other devices like the rest of the game.
- **A run in the middle of an area isn't saved.** Leaving mid-area goes back to the last Waystone. That is simpler and
  safe with two devices.

### All versions, phones first
- **Everything is `web/js`.** Desktop, Android, iPhone and the web app get it from the same files. Check
  `mobile/scripts/build-www.mjs` copies the new files, and test the phone build at 360-412 px.
- **Phones and locked-down computers:**
  - Canvas 2D only (no WebGL);
  - no downloads, and art fetched per area (`artahead`);
  - at most 8 awake foes;
  - the map drawn in parts (today's camera already culls).
  - Measure frame time on an older phone before each release.
- **Controls:** today's battle touch (drag to walk, second finger to aim, the 2 × 2 move buttons). A relic is one small
  button (decision 10). Portrait on phones, like battles.

### Tests and simulation
- `tests/js/adventure.test.mjs`:
  - costs, stacking maths, director points;
  - seals count answers, not "Remembered";
  - under 1 s doesn't count;
  - the clock stops in cards;
  - items never leave the run;
  - nothing pays coins from cards.
- `tools/game_sim/adventure-sim.mjs` plays runs with computer players (as `raid-sim.mjs` does) to tune foe strength,
  drops and letters. The owner judges balance by simulated win rates. Target: about half of first runs reach the
  Archive.
  **Run every Adventure sim with `--real`** (since 2026-12-23): it starts an area with every switch the game has
  released, read from `web/js/prototype.js` here and on `origin/main` (a release's switches do not always come back
  to the working branch) by `tools/game_sim/real-rules.mjs`, as `adventure-ui.js` does. Without it
  a sim still plays the rules it was first written for (old moves, multiple-choice fights), kept only so older results
  can be made again, and it says so. The far and close-up foes were first tuned that way and came out three times too
  tough in the app. `adventure-roles-sim.mjs taps` counts a foe's attacks to fall as normal taps, by the real rules.
  `tests/js/advrealrules.test.mjs` fails when the sims' list of switches and the game's own start differ.
- `tools/i18n/extract.mjs` picks up the new strings at release.

---

## 11. Phases (each one can ship on its own behind `feature()`)

| Phase | Flag | What's playable | Rough size |
|---|---|---|---|
| **1. One area** | `adventure` | Camp → Willow falls (forest map) → walk, 6-10 roaming wild foes, 1 v 1 fights where you stand, the energy shield during cards, loose letters, Willow falls' own ground, props and falls (built around its foes: bramble tunnels, moss rings, lily pads), its current hazard, 5 foes (Inkling, Page wisp, Thornhog, Puffcap, Lily leaper), satchels (letters + 1 card) with the 16 Commons, a Waystone with 5 real cards, the Si'lat guardian, run summary, Item book | the engine pieces (advbattle, hooks, walk-with-no-foe), ~25 icons, Waystone + satchel art |
| **2. The run** | `adventure` | 3 areas (tier 1-3 placeholders on existing themes), fog clock and label, difficulty level choice, big chests, Uncommons, word shrines, sealed vaults, the two doors with their words, "Switch your words?" after each area, save at Waystones, the cauldron at camp, the first secrets (cracked walls, side caves, word stones, meaning floor) | ~15 icons, shrine and vault art, sims |
| **3. The six spots** | `adventure_spots` | all six fishing-spot areas with their own ground, props, landmark, hazard and 3 local foes each, the other makings, their light and weather, their guardians (raid art + 2 new), Legendary and Guardian items, elites, Muffle carts, forges, scrap | 2 bosses, ~20 icons, crowns |
| **4. Deep places** | `adventure_deep` | the dungeon, fort and Echo mines (tier 4), fog walls on secret rooms, secret systems (tunnels, lantern chain, tide gates) and the other puzzles, the camp fire, relics (the owner said yes), the Quiet Market, the fogged and sealed doors | mines theme, relic art |
| **5. The Archive** | `adventure_archive` | the Archive, the Word Collector, **the Collector's skins**, Fog altars and Fog-touched items, Echo items, the Lost Steps, "Go deeper" loops and night variants |
| **6. Together** | `adventure_party` | friends and guild-mates join (decision 13), the lobby SQL (v31), shared Waystones, the access-table row | lobby, host pictures, checks, Realtime load test | Archive theme, Collector art, lore lines |
| **7. Polish** | `adventure_packs` | packs of 2-3 foes at once (engine), item list to ~80, more variants, music, translations, release on the owner's say-so | engine work + sims |

Each phase gets its decision pictures and films before it is offered for release. Nothing is released without the
owner's "merge it to live".

---

## 12. Balance targets (to be tuned by simulation, not feel)
- **Run length (short run):** about 20 minutes of play, about 5 minutes an area plus the Archive. The clock stops in
  cards, so a slow card-reader isn't punished.
- **Items:** about 12-18 by the Archive (RoR2 has about 15-25 by stage 5 for a normal player).
- **Win rate:** about half of first full runs reach the Archive; about 1 in 4 beat the Collector.
- **Strength:** items may at most roughly double a creature's damage by the Archive on Breeze. Players can stack more
  on Storm, where the fog also climbs faster.
- **Coins from fights** (the owner chose yes): the same per-fight pay as wild battles, with a daily cap. Plus the
  Collector's skins for beating the final boss.

---

## 13. The owner's rules, checked (and where they become decisions)
| Rule | How Adventure keeps it | Decision? |
|---|---|---|
| **No money** | Nothing in Adventure is ever sold. Loose letters are run-only and can't be bought. No pay-to-continue. No Shrine of Chance | none |
| **No battle strength** | Item power exists **only inside a run, only against the game's own foes**, and is gone when the run ends. Nothing reaches PvP, ranked, raids or gyms. Talents and well-fed bonuses already work this way ("against the game only"). Today wearables are cosmetic by rule, so stat items are new | **1** (items reset or carry over), **7** (what you take home) |
| **No pay for tapping** | Cards under 1 s don't count. Seals count answers, not "Remembered". Battle questions pay nothing extra for speed | 3 |
| **Online play (co-op)** | Friends and guild-mates only; no under-16 or signed-out access; blocked players never meet; a new SQL file and an access-table row; everything arriving is checked, as raids do | 13 |
| **No pet rankings** | Items belong to the run, not a creature. The run summary shows the team, never a grade. The Item book shows items found, not creatures. No leaderboard of creatures | none |
| **Every feature in all versions** | Pure `web/js`, checked in desktop, Android, iPhone and the web app at every phase | none |
| **Mobile web and locked-down browsers first** | Canvas 2D, no downloads, art per area, 8 foes cap, save at Waystones, short run by default | 4, 6, 10 |
| **The Word Collector not shown until the owner says** | The owner said yes (decision 8, 2026-12-10): he is the final boss, built in phase 5 | answered |
| **Plum means new words** | Fog-touched items use Resurrect 64 violet, not the app's plum | none |
| **New features as prototypes** | Every phase behind its own `feature()` row | none |

---

## 14. Decisions for the owner

### Answered by the owner, 2026-12-10
| # | Question | The owner's answer |
|---|---|---|
| 1 | Do items stay after a run? | **A:** items reset after each run (the Item book keeps what you found) |
| 2 | Where do real flashcards come in? | **A**, with **5 cards for every Waystone**, and **chests need cards too** (1 for a satchel or a cart, 2 for a big chest). Also **secrets and puzzles** that unlock hidden entrances, caves and systems holding chests (section 7.1) |
| 3 | What if no cards are due? | **A**, and after each area it asks whether to **switch words**, with the same picker the other mini-games use (`openWordChoice`) |
| 4 | How long is a run? | **A:** 3 areas + the Archive, about 20 minutes, saved at each Waystone |
| 5 | How does it get harder? | **A:** "it just progressively gets more intense the longer you go like in risk of rain". Also: **creatures are invincible while answering flashcards, shown by an energy shield** (section 7) |
| 6 | How many foes at once? | **C:** one at a time first, small packs later, **and friends and/or guild-mates can join** (section 7.2) |
| 7 | What do you take home? | **B:** coins like any battle (daily cap), **plus special skins won by beating the final boss, "they must be very cool"** (section 8) |
| 8 | Does the Word Collector appear? | **A:** he is the final boss |
| 9 | How do you pick the next area? | **A:** one of two doors, **with a lore reason and more ideas** (section 4.1) |
| 10 | An active relic with its own button? | **A:** yes |

The owner's words: "I think the currency the creatures drop should be based on our lore. We need players creatures to
be invincible while answering flashcards, this should be represented visually by a energy shield. Items reset after
each run I think 5 wake each way stone. Flashcards, They should also need to be answered for chests. And maybe certain
special puzzles to unlock, like secret things in the overworld. Like maybe secret entrances, caves, systems, like things
that hold chests inside of them. 3a also after each area it will ask to if they want to switch folders to another, same
picker as the one in the already made word switcher for the other mini games 4A 5 it just progressively gets more
intense the longer you go like in risk of rain 6 C but your friends and or guild can join 7 coins also special skins
can be won from beating the final boss (they must be very cool) 8 final boss 9 choose one of two doors (this must get a
lore explanation and maybe some more creative ideas 10 yes"

### Answered by the owner, 2026-12-10 (pictures 11-13): "11 loose letters, 12 c, 13 A"
| # | Question | Options | The owner's answer |
|---|---|---|---|
| 11 | What do foes drop (the lore currency)? | A **Loose letters**: the stolen letters fall out when the fog leaves a creature / B Wisp-lights: the fog's wisps turn to light / C Word-crumbs: crumbs of sleeping words | **A: Loose letters** |
| 12 | Which door ideas go in? | A two word-arches only / B + a fogged mystery door now and then / C B + a sealed third door once a run, to a hidden place | **C: all three** |
| 13 | How many can play together? | A up to 4, like Risk of Rain 2 / B up to 8, like raids / C 2 only | **A: up to 4** |

The pictures are in the main chat's notes folder:
`C:\Users\chris\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_baaec0af-0d45-4a10-82e7-e6890f9401b9\adventure-mode\`

### Answered by the owner, 2026-12-10 (pictures 14-15): "1A 2A (There should be legitmte lore behind each one and they should interact with the enbionrment in different ways and the envionrment should be built around them in some way)"
| # | Question | Answer |
|---|---|---|
| 14 | Who are the common foes? | **A**: two families, each area's fog-muddled locals + the Collector's makings |
| 15 | How many kinds of common foe? | **A**: 3 local per area + 6 makings = 35 kinds |
| + | (his words) | every foe has its own lore, meets its area in its own way, and the area is built around it: section 6.6 |

### Answered by the owner, 2026-12-10 (pictures 16-17): "Decision 1A, yes. Decision 2. Adventure 17, where players read each foe's story. C, no text at all."
| # | Question | Answer |
|---|---|---|
| 16 | In Muffle-built places, may some foes be "nameless things"? | **A**: yes, 3 of the 35 (Empty helm, Crossbow scarecrow, Gargoyle), only in places the Muffles built; the rest are animals |
| 17 | Where do players read each foe's story? | **C**: no text at all. No Field journal, no line on first meeting. Each foe's story is told only by its place: nests, burrows, spouts, and what changes when it is beaten. Plain foe names and the Item book stay. So the area art carries the lore: section 6.6's "Built around it" and "When beaten" columns are what must be drawn |

### Answered by the owner, 2026-12-13 (pictures in `decision-pictures`, after v0.94.0)
The owner first asked (2026-12-13): "chest should take 10 cards to open … a waystone should probably be like another
10 cards" (26338b318: satchels, cloaked and big chests, carts and the Waystone take 10 real cards; was 1, 1, 2, 1 and 5).

| Picture | Question | The owner's answer |
|---|---|---|
| `adv-vault-price.png` | The vault now that chests take 10 cards: A 15 / B 10 / C the old 8 | **A**: 15 cards, still the dearest chest |
| `adv-chest-letters.png` | Chests cost loose letters as well as cards: A keep / B cards only / C half the letters | **A**: keep the letters (a satchel 5 letters + 10 cards, rising with the fog) |
| `adv-run-length.png` | A run now asks about 240 cards, about 43 real minutes (was about 52 and 21): A keep / B fewer chests / C a short-run option | **A**: keep 10 cards everywhere. Chests stay optional, so a player can still run shorter |
| `adv-boss-crowd.png` (the foes team's) | Foes during a boss fight | **B**: no new foes once a boss wakes; the ones already there stay. Already so since phase 1 (the director spends only while exploring); `tests/js/advbosscrowd.test.mjs` keeps it |
| `adv-run-difficulty.png` (the foes team's) | Difficulty after the boss fix (71739bc6a) | **A**: keep it as it is |
| `adv-next-build.png` | What to build next: A the Collector's skins / B the camp / C "Go deeper" / D play together | **D**, then shelved the same day: "raids will be the multiplayer thing" |
