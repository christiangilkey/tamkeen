# Adventure mode: the game plan (2026-12-10, planning only, no game code yet)

**In plain words.** Adventure is a new way to play the creature game. You take your team of three into the fog, walk
around big maps with the same movement and moves as today's battles, open chests, fight wild creatures, and pick up
**items that make you stronger for the rest of that run**. The run gets harder every minute, like Risk of Rain 2. To
move on from each area you wake a **Waystone** by answering a few of your **real flashcards** (counted reviews, the same
ones the Vocab tab would give you). The last area is the Word Collector's Archive. When the run ends, its items are
gone, but every item you have found stays in your **Item book**, and you keep the usual rewards from the cards you
answered. Areas follow the six fishing spots, then add caves, a dungeon and a fort.

Nothing here is built yet. Decisions for the owner are at the end (section 14), one picture each, with my picks marked.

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
| Gold from kills, chests cost gold × coeff^1.25 | **Glimmers**: run-only sparks dropped by foes, gone at the end of the run | No money and no coins inside the run; nothing is ever bought with real money |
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
  -> Area 1 (explore, fight, glimmers, chests, shrines, seals)
     -> Waystone: answer real cards to wake it (clock stops) -> its guardian -> guardian's item
        -> Choose the next door (2 areas offered) -> Quiet Market sometimes (clock stops)
  -> Area 2 -> Waystone -> Area 3 -> Waystone
  -> The Archive: the Word Collector (decision 8)
  -> Run ends: summary, Item book entries, usual rewards (decision 7); or "Go deeper" (loop)
```

- **Inside an area.** Your lead creature walks the map with today's movement (drag to walk, keys, stick). Wild foes
  wander. Come close and a fight starts *where you stand*, with today's battle rules: moves, questions on each move,
  aiming, heavy holds and swapping. Win and they drop glimmers. Chests cost glimmers. The fog clock ticks while you
  walk and fight.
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

- **Short run (my pick in decision 4):** tier 1 → tier 2 → tier 3, then the Archive. The tier 4 places join a longer
  run or a loop.
- **Variety, like RoR2's map variants:**
  - Every area has a seed, so the layout, chests, the Waystone's place and the side rooms change each time.
  - Each area gets 2-3 variants: day or night, rain or none, and a "flooded" or "burnt" look.
  - Loop 2 brings night variants, as RoR2 does.
- **The fishing link:** the area you're in uses that pond's name and water, and its fish show in the water. A spot
  stays locked in Adventure until the pond is open in fishing (`open` in `PONDS`), so fishing progress opens Adventure
  areas without giving strength.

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

### 5.3 Starter list (47 items, plus Echo examples)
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
| 9 | Moth jar | picking up glimmers heals 1% | adds up |
| 10 | Muffle scarf | the first hit after 6 s untouched does 15% less | less each time |
| 11 | Root boots | standing still 1 s: +10% defence (like Bustling Fungus) | adds up |
| 12 | Hint pouch | hint cards (they take away 2 wrong answers) turn up 25% more often | adds up |
| 13 | Ink drop | your hits mark the foe; marked foes take +5% | adds up |
| 14 | Trail map | shows one more chest or seal on the minimap | adds up |
| 15 | Kettle | after each won fight, heal 8% | adds up |
| 16 | Bright button | +5% chance a foe drops a Common item | less each time |

**Uncommon (12)**
| # | Item | What it does | Stacks |
|---|---|---|---|
| 17 | Echo bell | heavy attacks ring again 0.5 s later for 20% | adds up |
| 18 | Thorn vest | 15% of damage taken goes back to the foe | adds up |
| 19 | Second wind | when a creature faints, the next comes in with a 20% shield | adds up |
| 20 | Glyph chalk | each right battle answer fills a glyph; 5 glyphs make your next move a free heavy | fewer glyphs needed (5, 4, 3 ...) |
| 21 | Wanderer's lantern | +1 hint card at the start of every fight; picking one up heals 5% | adds up |
| 22 | Fog lantern | clears the fog wider round you; seals show what they hold | adds up |
| 23 | Hunter's horn | after a won fight, +25% speed and attack for 6 s | longer each copy |
| 24 | Steady hands | aim moments last +0.3 s | adds up, capped at +1.2 s |
| 25 | Spring water | healing ground heals double; burning ground hurts half | multiplies |
| 26 | Scavenger's bag | 10% chance a small chest holds two | less each time |
| 27 | Bargain ribbon | forges and carts cost 15% fewer glimmers | less each time |
| 28 | Static coil | hits arc to a second foe within reach (once packs exist, decision 6) | adds up |

**Legendary (8)**
| # | Item | What it does | Stacks |
|---|---|---|---|
| 29 | Phoenix plume | once an area, a fainted creature gets up at 40% | +1 use a copy |
| 30 | Storm crown | every 4th hit calls lightning for 150% | +100% a copy |
| 31 | Leviathan scale | +40% health; hits under 5% of your health do nothing | adds up |
| 32 | **Scholar's quill** | every real card you answer this run gives +2% to all stats (cap: 30 cards a run) | +2% a copy |
| 33 | Twin shadow | each move also fires a copy at 60% | +30% a copy |
| 34 | Ember heart | burning foes burn twice as fast | multiplies |
| 35 | Seed of ages | heal 1.5% a second in fights | +1% a copy |
| 36 | Moon halo | under 25% health, time slows for 2 s (once a fight) | longer each copy |

**Guardian items (6)**, one per area guardian:
| # | Item | Guardian | What it does |
|---|---|---|---|
| 37 | Si'lat thorn | Si'lat | every 8 s, a hit roots the foe for 1 s |
| 38 | Ifrit cinder | Ifrit | heavy attacks leave a patch of fire |
| 39 | Marid stopper | Marid | heavy hits stun briefly |
| 40 | Half shadow | Nasnas | after a dodge, unseen for 1.5 s |
| 41 | Leviathan wake | Tide leviathan | dashes leave a wave that pushes |
| 42 | Geode core | Geode warden | +20% defence; crystals throw shots back |

**Fog-touched (5)**: from a **Fog altar**. You answer one of *your own hardest words* (loot.js "boss words", missed on
4 days) as a real card. Right or wrong, you take the item: the price is studying the word, not getting it right.
| # | Item | Gift | Cost |
|---|---|---|---|
| 43 | Collector's jar | +50% attack | battle questions give 3 s, not 5 |
| 44 | Hollow bell | all healing ×2 | ground never heals you |
| 45 | Glass lantern | double damage | half health (like Shaped Glass) |
| 46 | Whispering map | the whole area is shown | chests cost 50% more |
| 47 | Hush stone | foes can't use their "other" move | nor can you |

**Echo (later phase)**: found in the Collector's broken jars. Taking one turns every copy of its partner into it:
- Echo of the pebble: +6% attack becomes "every 5th hit +60%".
- Echo of the feather: dodging becomes "a dodge returns the hit".
- Echo of the kettle: healing after fights becomes "heal 2% for each foe left in the area".

Aim for about 80 items by the last phase (about 25 / 25 / 15 / 9 / 6 / 6).

**Relics (equipment), if decision 10 says yes.** One at a time, with a cooldown, on one small extra button:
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
  - It spends them on wild creatures of the area's element, and on **elite foes** at ×6 cost.
  - Wild creatures are built by `wildTeam()` with the area's element.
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
- They drop more glimmers, and sometimes an item.

### 6.4 Chests and other things to use
| Thing | Cost | Gives |
|---|---|---|
| Satchel (small chest) | 25 glimmers × fog^1.25 | 79% Common, 20% Uncommon, 1% Legendary |
| Big chest | 50 × fog^1.25 | 80% Uncommon, 20% Legendary |
| **Word-sealed vault** | **8 real cards** (no glimmers) | 1 Legendary; tier 2 and later |
| Muffle cart | 25 / 50 × fog^1.25 | 3 items shown, you take one (the multishop) |
| **Word shrine** | **3 real cards** | choose 1 of 3 Uncommons |
| Brazier of challenge | free | the next guardian is twice as strong and drops twice as much (Shrine of the Mountain) |
| Muffle forge | one of your items | an item of the same tier that you can see (the printer) |
| Scrap pile | an item | scrap of its tier, used first by forges |
| Cauldron (camp only) | 3 Commons → 1 Uncommon; 5 Uncommons → 1 Legendary | |
| **Fog altar** | **1 real card from your hardest words** | 1 Fog-touched item |
| **Fog wall** over a secret room | **3 real cards** | the room behind it: a free satchel or relic |
| Camp fire (between areas) | **optional 5 real cards** | the whole team healed |

- **Glimmers left when you leave** become a small heal, the way RoR2 turns unspent gold into experience, so you spend
  before you go.
- **No Shrine of Chance**, because paying to maybe get nothing feels like gambling. No pay-to-continue, ever.

---

## 7. Real counted flashcards: where they gate or power the run

This is how the player still learns. It is the heart of the plan.

1. **Waystones (the exit). This is the required part.**
   - Each area's exit wakes only after you answer about 5 real cards there: 5, then 6, then 7, and 8 in the Archive.
   - The cards come from **the real Vocab queue**, docked under the game the way the pond and the farm do it
     (`dockReview`). They are FSRS-graded, sent to `/reviews`, earn XP and roll for glow, exactly like the Vocab tab.
   - Then the guardian comes.
   - A short run therefore asks for about **25 real cards**, plus the optional ones below.
2. **Optional places that pay for more cards:**
   - word shrines (3 cards);
   - sealed vaults (8);
   - fog walls (3);
   - the camp fire (5);
   - the Fog altar (1 hard word).
   - About **40-60 cards** for a player who opens everything.
3. **Scholar's quill** (Legendary) and its Common partner "Ink-stained page" (+1% to all stats per card, later phase)
   make cards **power** the run, not only open it.
4. **Battle questions stay as they are today.** Each move asks a word, and right answers fire. They are the game's own
   word practice (`rules.answerQuestion`, not FSRS), so battling is unchanged, as the owner asked.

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

---

## 8. Lore: the road to the Word Collector

The Muffles' own story already points here: the owner wants "an adventure campaign around him later" (HANDOFF "Lore:
The Forgetting"). Adventure is that campaign.

- **Why go.** The Word Collector didn't only fog the village. He walked the land afterwards, **bottling the sleeping
  words in jars**; Tuck's rumour "he keeps the words in jars" turns out true. The jars sit in his Archive, past the
  fog. Each run is a trip into the fog toward it.
- **The fog's foes.** Wild creatures in the fog are "fog-muddled": not evil, just lost. When you beat one, it shakes
  the fog off and runs home. No creature is "killed", which keeps the game cosy.
- **Waystones** are the old Muffle road-stones, word-stones like the Wellspring Glyph but small. The Collector put them
  to sleep. Words wake them, as words wake everything in this world: "every word you learn wakes one of ours". The
  rule stays true, because real learning is what wakes them.
- **Guardians** are the Collector's jar-keepers: the mythic spirits already drawn for raids (Si'lat, Ifrit, Marid,
  Nasnas) and new keepers for the tide and stone areas. **The Forgetting** itself (the raid boss) can drift through
  Mistmere as a mid-run danger.
- **Items** are things the Muffles lost or left behind in the fog: Tuck's kettle, the lantern girl's spare lantern, a
  fisher's tide shell. Their item-book entries carry one line of story each, written for all 18 languages.
- **The Word Collector** (decision 8).
  - My pick: you meet him at the end of the Archive and break his jars. He escapes each time ("Words always find their
    way home ... but I collect faster"), so the story can keep going.
  - Each run that reaches him frees a jar. A freed jar gives the village a new Muffle line, never strength.
  - Rule kept: a word only wakes in the learner by real learning. Jars are story, not a learning shortcut.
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
| Areas | the 12 existing themes cover most areas; **new**: Archive theme (floor, wall, shelves, jar props, rugs, broken-jar decals) and Echo mines (rails, carts, lantern beams) | ~2 tile sets, ~25 props |
| Waystone | dormant, waking (4 frames), lit (4 frames), beam | 1 prop, ~10 frames |
| Chests | satchel, big chest, sealed vault, Muffle cart (each closed, opening 3 frames, open) | 4 × ~5 frames |
| Shrines and places | word shrine, brazier of challenge, Muffle forge, scrap pile, cauldron, fog altar, fog wall (uses fog_wisps), camp fire, doors (2 kinds), portal | ~11 props, ~40 frames |
| Item icons | 47 at 16 × 16 (+ a 32 × 32 picture for the item card) | ~95 |
| Relic icons | 6 | 6 (+6 big) |
| Tier frames, glimmer, fog-clock icon | UI pieces | ~10 |
| Elite crowns | 6 element auras × 4 frames | 24 frames |
| Guardians | reuse Si'lat, Ifrit, Marid, Nasnas, Mumbler, Static, Blank Page; **new**: Tide leviathan (walking form), Geode warden, each idle / attack / hurt / down at 96 px | 2 new × 4 strips |
| The Word Collector | 128 px: idle, cast, hurt, flee, and jar-smash FX | ~5 strips |
| FX | glimmer drop, pickup, seal breaking, waystone beam, fog clearing, burn, shock, root, stun, echo ring | ~10 strips |
| Wild foes | none new: built from creature parts as today | 0 |
| Screens | area HUD (clock, label, glimmers, item strip), item pickup card, Item book, door choice, run summary, camp | 6 screens (code, DESIGN.md) |
| Words | ~50 item names + descriptions + story lines, ~10 area names, ~40 Muffle lines, UI strings; 18 languages | ~600 strings |
| Sound | synthesised in code like reveal.js | 0 files |

About 150 new pictures or strips in all. Most is small (16 px icons); the big pieces are 3 bosses and 2 tile sets.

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
| `adventure.js` (pure) | The run's state: seed, area list, fog clock, glimmers, items, team health. Its rules (costs, drops, card counts) are numbers at the top. Also `cleanAdventure` for `rules.normalize` |
| `advitems.js` (pure) | `ITEMS` (tier, stacking, numbers) and `applyItems(fighter, items)` for stat items, plus the hook handlers (on hit, on hurt, on faint, on win) |
| `advmap.js` (pure) | Wraps `generateMap` and places the Waystone, chests, shrines, seals, fog walls and foe camps with the area director's points |
| `advdirector.js` (pure) | The foe director: points per second, spawn choice, elites, the cap of 8 |
| `advbattle.js` | The trick from `crowdbattle.js`, the other way round. One arena (the whole area). Your team's `newLiveBattle` fights a **stand-in**. When a foe comes close, its health and stats are copied into the stand-in, and copied back out when it leaves or falls. Foes that aren't engaged walk on the map as plain walkers. Later, packs = several stand-ins (decision 6) |
| `adventure-ui.js` | Drives `runLiveBattle` through `setup.net`, as `raidlive.js practiceNet` does. Draws the HUD, the props and the fog. Docks the reviewer for seals and Waystones |
| `advbook.js` + `advbook-ui.js` | The Item book: which items have been seen, story lines, best depth (no creature ranks) |

### Small, careful changes to existing files
- **`livebattle.js`:**
  - add an optional `hooks` option (onHit, onHurt, onFaint, onWin, cooldown and hold multipliers);
  - add a "no foe engaged" state, so you can walk with nothing to fight.
  - Both default to "do nothing", so every other mode plays exactly as now.
  - Re-run `move-audit.mjs` and `gym-trials.mjs` to show nothing moved.
- **`livebattle-ui.js`:**
  - draw props from the Adventure layer;
  - add a small "end of fight" call for `net`. Today there is no `onEnd`; `net.finish` is used.
- **`rules.js`:**
  - `state.adventure = {run, book, best}` in `newState()`;
  - add it to `normalize`;
  - give it a `merge.js` rule: the newest run wins, and the Item book joins across devices.
- **`prototype.js`:** rows `adventure`, then `adventure_spots`, `adventure_deep`, `adventure_archive`, `adventure_packs`.

### Save and devices
- **The save stays small:** seed, area index, clock, glimmers, item counts and team health, a few hundred bytes. It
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
  drops and glimmers. The owner judges balance by simulated win rates. Target: about half of first runs reach the
  Archive.
- `tools/i18n/extract.mjs` picks up the new strings at release.

---

## 11. Phases (each one can ship on its own behind `feature()`)

| Phase | Flag | What's playable | Rough size |
|---|---|---|---|
| **1. One area** | `adventure` | Camp → Willow falls (forest map) → walk, 6-10 roaming wild foes, 1 v 1 fights where you stand, glimmers, satchels with the 16 Commons, a Waystone with 5 real cards, the Si'lat guardian, run summary, Item book | the engine pieces (advbattle, hooks, walk-with-no-foe), ~25 icons, Waystone + satchel art |
| **2. The run** | `adventure` | 3 areas (tier 1-3 placeholders on existing themes), fog clock and label, difficulty level choice, big chests, Uncommons, word shrines, sealed vaults, door choice, save at Waystones, the cauldron at camp | ~15 icons, shrine and vault art, sims |
| **3. The six spots** | `adventure_spots` | all six fishing-spot areas with their light and weather, their guardians (raid art + 2 new), Legendary and Guardian items, elites, Muffle carts, forges, scrap | 2 bosses, ~20 icons, crowns |
| **4. Deep places** | `adventure_deep` | the dungeon, fort and Echo mines (tier 4), fog walls on secret rooms, the camp fire, relics (decision 10), the Quiet Market | mines theme, relic art |
| **5. The Archive** | `adventure_archive` | the Archive, the Word Collector, Fog altars and Fog-touched items, Echo items, the Lost Steps, "Go deeper" loops and night variants | Archive theme, Collector art, lore lines |
| **6. Polish** | `adventure_packs` | packs of 2-3 foes at once (engine), item list to ~80, more variants, music, translations, release on the owner's say-so | engine work + sims |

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
- **Coins from fights:** decision 7; if yes, the same per-fight pay as wild battles, with a daily cap.

---

## 13. The owner's rules, checked (and where they become decisions)
| Rule | How Adventure keeps it | Decision? |
|---|---|---|
| **No money** | Nothing in Adventure is ever sold. Glimmers are run-only and can't be bought. No pay-to-continue. No Shrine of Chance | none |
| **No battle strength** | Item power exists **only inside a run, only against the game's own foes**, and is gone when the run ends. Nothing reaches PvP, ranked, raids or gyms. Talents and well-fed bonuses already work this way ("against the game only"). Today wearables are cosmetic by rule, so stat items are new | **1** (items reset or carry over), **7** (what you take home) |
| **No pay for tapping** | Cards under 1 s don't count. Seals count answers, not "Remembered". Battle questions pay nothing extra for speed | 3 |
| **No pet rankings** | Items belong to the run, not a creature. The run summary shows the team, never a grade. The Item book shows items found, not creatures. No leaderboard of creatures | none |
| **Every feature in all versions** | Pure `web/js`, checked in desktop, Android, iPhone and the web app at every phase | none |
| **Mobile web and locked-down browsers first** | Canvas 2D, no downloads, art per area, 8 foes cap, save at Waystones, short run by default | 4, 6, 10 |
| **The Word Collector not shown until the owner says** | He appears only in phase 5, and only if decision 8 says so | **8** |
| **Plum means new words** | Fog-touched items use Resurrect 64 violet, not the app's plum | none |
| **New features as prototypes** | Every phase behind its own `feature()` row | none |

---

## 14. Decisions for the owner (one picture each, my pick marked)

The pictures are in the main chat's notes folder:
`C:\Users\chris\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_baaec0af-0d45-4a10-82e7-e6890f9401b9\adventure-mode\`

| # | Question | Options | My pick |
|---|---|---|---|
| 1 | Do items stay after a run? | A reset, but the Item book keeps what you found / B everything resets, no book / C a few items carry over | **A** |
| 2 | How do real flashcards gate the run? | A wake each Waystone with cards, plus optional seals / B cards are the money for chests / C cards only open optional extras | **A** |
| 3 | What if no cards are due? | A your own new cards, then practice cards that don't change your schedule / B seals open for free / C Adventure waits until you study | **A** |
| 4 | How long is a run? | A 3 areas + the Archive, about 20 min, saved at each Waystone / B 4 areas + the Archive, about 30 min / C endless until you fall | **A** |
| 5 | How does it get harder? | A a fog clock that rises each minute and stops during cards / B only per area cleared / C a clock that also runs during cards | **A** |
| 6 | How many foes fight you at once? | A one at a time, where you meet it / B packs at once (big engine work first) / C one at a time first, packs of 2-3 later | **C** |
| 7 | What do you take home? | A only things to see (Item book, trophies) + the usual card rewards / B A + coins like any battle, with a daily cap / C A + a Keepsake chest of cosmetics at the end | **B** |
| 8 | Does the Word Collector appear? | A final boss of the Archive who escapes each time / B never seen, only his jar-keepers / C only after a set number of runs or 3,000 known words | **A** |
| 9 | How do you pick the next area? | A choose one of two doors / B a fixed order like the fishing spots / C random | **A** |
| 10 | An active relic with a cooldown? | A yes, one small extra button / B no, all items work by themselves / C the relic takes your "other" move's place during the run | **A** |
