# Tamkeen world bible: the world of Adventure, and the village that lives beside it

The owner, 2026-12-10, in his words: "I want an exceptionally large amount of world building in my journey adventure
part of the game. I want a lot of suggestions on lore and how you can deepen it. I want, like conflicts and motives.
I want lots of items that give a wide variety of buffs in a way that keeps gameplay fresh and interesting every run.
I want it to be a roguelike. I want every place that the user goes to feel very fresh, new, and interesting, with its
own lore and background and feel. If this requires us to change some of the fishing locations, then that is also fine.
But I want them to feel distinct and interesting and have real lore with depth. And I want this to relate to some of
the things that the villagers say as well in town. I want the world to feel actually like alive."

**What this is.** A design and writing document. Nothing in it is built yet. It sits on top of
`game/ADVENTURE-PLAN.md` (the run, the 35 foes and how each area is built around them, sections 4, 6.5, 6.6, 7, 8)
and the canon in HANDOFF "Lore: The Forgetting". Where the plan already says something, this file points to it
rather than repeating it. The owner's open choices are in **section 10**, each with options and a pick; until he
chooses, the picks are what this file assumes. **Section 12** is Adventure's story told in full, with every line the game shows for it
and where in the code each one lives (the lore team, 2026-12-11).

**Rules this file keeps (all the owner's):**
- A word wakes **only by real learning**. No item, jar, boss or event ever wakes a word or stands in for a review.
- **No Muffle is ever a foe.** Nobody dies: locals shake off the fog and go home, nameless things fall still,
  makings come apart into letters.
- **No foe text in the game** (decision 17 C): the places tell each foe's story. Lore reaches the player through the
  places, the Muffles' lines, Old Oro's stories, the Item book's one line per item, and (if the owner picks it,
  decision W6) story pages found in secret places.
- **Rewards:** no money, no battle strength outside the run, nothing paid, nothing that makes a real review
  skippable, no pet rankings, no mark on a creature as better or worse.
- Colours: plum is only for new words; the fog is Resurrect 64 violet (`905ea9`, `a884f3`); **teal** (`0eaf9b`,
  `30e1b9`, `8ff8e2`) is the colour of a remembered word (the shield, a woken Waystone).
- The Word Collector is Adventure's final boss (decision 8). The HANDOFF line "he does not appear in the game" is
  older than that decision and should be updated to say he appears only in Adventure's Archive.

---

## 1. The heart of it, in one line

**A word is kept by being used.**

Every part of the world turns on that one idea:
- The **Word Collector** believes the opposite. He thinks a word is kept by being locked away, safe from change and
  from careless mouths. So he bottles words in jars, and a word in a jar is a word nobody says.
- The **Forgetting** is what happens to words nobody uses. It was his spell, but it has grown a hunger of its own:
  it feeds on words that nobody revisits.
- **The player** is the living answer to him. A learner's words are *kindled*: they are being used, reviewed and
  said, so the fog can't hold them. That is why the shield rises while you answer real cards, why only real cards
  wake a Waystone, and why every word you learn wakes one of the Muffles'.
- Spaced repetition is not a game rule bolted onto the story: in this world it is literally how words are saved.

---

## 2. History: five ages

### 2.1 The Wellspring (before anyone remembers)
Under the hill behind the village is a spring, the **Wellspring**. The first words rose out of it with the water.
The **Wellspring Glyph** in the cave is the stone the Muffles set over it to mark the place.
- The Wellspring's language is the **root tongue** that every other language grew from. A traveller who listens to
  it hears the language their own heart is reaching for: to one learner it sounds like Arabic, to another like
  Korean. This is why the Muffles' words wake as *your* language's words, in any of the 18 (decision W2).
- The water carries words downhill: the stream past the Wellspring Trail, the falls above it, the springs and wells.
  Wherever the water goes, words grew thick: that is why the Muffles built along it.

### 2.2 The Singing Age (the Muffles' good centuries)
The Muffles settled round the spring and spoke a language "so full their village sang".
- **The law of names.** In this world a thing remembers what it is *for* while someone still says its name. A
  lighthouse stays a lighthouse because someone calls the word for light each night. A road stays a road while its
  Waystone says its name. A guard's helmet guards while someone calls it "guard". This one law explains the whole
  Adventure bestiary (plan 6.6): lose the name, and an animal forgets its ways, an object forgets its use.
- **Everyone had a word job.** Frogs at Willow falls sang the falls' name at dusk. Watchmen on the moor named the
  storms. The Echo mines echoed the miners' words so they could find their way home. Bath-keepers at Ember springs
  counted the vents' breaths. The **lantern girl** (Oro's second story) held a lantern on the rocks one dark night,
  and the tower built where she stood kept the word for light.
- **Her name was Lumi** (the owner, 2026-12-11: "sure, give her a name"). Short and soft like the rest of the cast,
  and to many learners it sounds like light (Latin *lumen*, Italian *lumi*, "lamps", French *lumière*), so when Nell
  finally says it, the player hears why. **Nobody in the game says it** until then: it was the first Muffle name the
  Collector jarred (4.10), so Oro's story says only "a young girl", Nell says "her name", and the item is "the lantern
  girl's lantern". It is spoken once, on Lantern night (7.3, arc 7), and from then on Nell and Ebb use it.
- **The Waystones**: the Muffles set a small word-stone, a sister of the Glyph, at every road's start. Each one
  *said* its road's name, and travellers followed the names.
- **The old ones.** The wild places were older than the Muffles. The jinn lived there (the Marid on the storm moor,
  the Ifrit in the fire under the springs, the Si'lat in the thickets, others). The Muffles and the jinn kept
  bargains made of names: say my name kindly, and I'll let your boats pass.
- **The Wayfarers**: road-singers who walked between villages trading songs and new words. New words came in by
  boat to the Old Harbour on the far shore.

### 2.3 The quiet guest (the Collector's story; decision W1)
A tall, quiet stranger came over the hills and lived among the Muffles for a season. He wrote down everything.
- **Who he was.** He was the last speaker of a language from far away, the **Old Hand** of a grey city of scribes.
  His people stopped speaking it one generation at a time, until he was the only one left, and then he forgot it
  too, a word at a time, with nobody to speak it with. He watched his mother tongue die, and he swore that no word
  would ever be lost again.
- **What he learned.** He spent his life on ink that holds a word, and glass that keeps it from changing. He came to
  the Muffles because theirs was the fullest language anywhere, the Wellspring tongue itself, and he wanted to save
  it before it went the way of his.
- **What turned him.** Living with the Muffles, he saw them be careless: children inventing words, old words
  dropped, songs changed every festival. To him every changed word was a little death. His pride told him the
  Muffles didn't deserve their words, and only he could keep them properly.
- **His name.** The first word he ever bottled was his own name, to keep it safe. So nobody says it now, not even
  him: he is only "the Word Collector". His name's jar is on his own desk (the Archive, 4.10): a long thread for later.
- He is **not evil**. He is grieving, proud and wrong. He means to save the words, and he is the reason they are lost.

### 2.4 The Forgetting (one night)
He cast the purple fog at night, while the village slept, because a word being said can't be taken, and at night
nobody speaks.
- The fog put the words to sleep. Then he walked the land with his makings, **bottling the sleeping words in jars**,
  and carried them to his Archive (Tuck's rumour is true).
- It took the songs, the names of roads, plants and storms, the word for light. The tower went dark. Tuck's children
  and the musician Fen left with the Wayfarers to look for music elsewhere. The fog's last wisps hid the steps north.
- The Muffles kept a handful of words "like old coins in a pocket": the ones they had said in their sleep, comfort
  words, children's names.
- **The spell went wrong.** He could jar a whole word, but the fog that carried the words kept the crumbs: torn
  letters, half-words, garble. Fed on crumbs, it grew a hunger of its own, and became **the Forgetting** that raids
  fight: "a fog full of muddled stolen words". It now eats whatever nobody revisits, even the labels on his own jars.
  (This joins the two old descriptions of the Forgetting: the canon's purple fog, and data.js "It fades whatever you
  don't revisit".)

### 2.5 Now (the player's time)
A traveller comes to the village, a learner. Their words are kindled, so the fog can't keep them, and every word they
learn wakes one of the Muffles'. The village slowly comes back (the Glyph chapters: songs, the lighthouse, the story
circle, the North Road). Adventure is the traveller walking out *into* the fog, along the old roads, toward the
Archive where the jars are kept.

---

## 3. Who wants what: the figures and their conflicts

| Figure | What they want | Why | Who they clash with |
|---|---|---|---|
| **The Word Collector** | every word kept in a jar, unchanging; in the end **the Wellspring itself**, so he can keep every language in the world | grief for his lost mother tongue, fear of loss, pride | the Muffles; the player; the fog he can no longer steer; the jinn he binds; the Si'lat, who steals from him |
| **The Forgetting** (the fog itself) | to swallow; it has no mind, only hunger | it is made of word-crumbs, and feeds on words nobody revisits | everyone, even the Collector: it eats his jars' labels (the Archive's Index mites) and swallowed three of the Muffles' built places whole (the Mumbler, Static, the Blank Page) |
| **The Hearth Muffles** (Oro, Odo, Mae, Hazel, Ebb) | their words back, safely; nobody else lost to the fog | "every word you learn wakes one of ours": patience is the way | the Wayfarers, who think waiting is losing |
| **The Wayfarers** (the Quiet Market caravan: Hollin, and Tuck's children Lark and Wick; once Fen) | to bring lost things home from the fog themselves, now | they left on the night of the fog and are ashamed to come back with nothing | the Hearth; Tuck, hurt that his children went |
| **The Marid** (Stormwatch tarn) | freedom from the Collector's bottle | it was the moor's free storm, bottled to guard the tarn; the bottle has cracked a little | the Collector (its jailer) |
| **The Ifrit** (Ember springs) | to keep the lighthouse's flame | the Collector paid it with the flame he took that night; without it, the Ifrit gutters out in the cold fog | Ebb and the cove, who want their first flame back |
| **The Si'lat** (Willow falls) | voices: she collects them, as he collects words | a rival collector, she serves him only to get near his jars, and steals the voices that sang the garden's names | the Collector (she steals from his carriers); the frogs |
| **The Nasnas** (Mistmere) | its missing half back | a traveller caught at the fog's edge the first night, half taken into the fog; the Collector promised it the half "when the last word is jarred" | itself; the player, whose learning makes that day never come |
| **Wild guardians** (the Tide leviathan, the Geode warden) | to guard their waters, as always | not the Collector's at all: the fog muddled them, so they guard against everyone | nobody on purpose |
| **The Collector's makings** (plan 6.6) | nothing: they do his work | built from stolen letters | everyone |

**How the conflicts show in play (all without foe text):**
- **The Collector vs the fog.** In late areas his makings are seen *fighting the fog*: Wax seals stamping fog banks
  back, Index mites (fog) nibbling his shelves. In the Archive his newest jars have patches, labels rewritten in a
  shakier hand. He is losing.
- **The Si'lat vs the Collector.** Behind the falls at Willow falls, her cave is full of cracked jars she took from
  ambushed Inklings, each with its glow gone and a voice in it instead: a frog's song, a Muffle laugh.
- **The Nasnas's bargain.** In Mistmere's stone ring, a jar on a stone holds a shadow shaped like half a person. You
  can't open it (it waits for the Archive arc).
- **Hearth vs Wayfarers.** Muffle lines (section 7): Mae says "Don't go near the purple wisps", while at the Quiet
  Market Lark says "Mother Mae still says that? Ha." Tuck won't say his children's names until you have met them.
- **The jinn's aims** change what beating them does in the story (not in strength): beating the Marid lets a storm
  out of its bottle that cleans the moor for the rest of that visit; beating the Ifrit lets a spark of the first
  flame escape, which Ebb asks about in the village (arc 7.3).

---

## 4. The places

Every area below has: what it is, its history, who lives there, what the Forgetting did to it, its feel (sound,
light, weather, colours), its foes and why they act as they do, its secrets, how it ties to the others, and what
changes in fishing. The foe tables themselves (how each foe uses its ground, what is built around it, what changes
when it is beaten) are in ADVENTURE-PLAN 6.6; here is the story behind them. **Each area also gets its own
Waystone**, carved in its own stone, so even the stone you wake tells you where you are (art list, section 9).

**One rule for "feel":** each area owns **one sound nobody else uses**, **one light**, and **one thing that moves in
the background**, so a player knows where they are from a single screenshot with the sound off, and with eyes
closed from the sound alone.

### 4.1 Lantern bay shore (tier 1, tide): "the coast the light can't reach"
- **What it is.** The outer coast past Lantern Cove's point: dunes, tide flats, black wreck-rocks, rock pools, the
  stumps of a drowned harbour, and a line of old beacon cairns along the cliff.
- **History.** Before the tower, the Muffles lit beacon cairns along this coast. The **Old Harbour** here was where
  boats from across the sea brought new words in, and where the Wayfarers sailed from. The lantern girl's rocks are
  at the point: the tower was built where she stood, and from this shore you see it across the water.
- **Who lives there.** Lampshell crabs, tide jellies, fog gulls (plan 6.6). Once: Muffle fishers. Lou (the old
  fisher on the square's bench) fished here every day, and his boat, the *Little Gull*, lies wrecked on the flats.
- **In the Forgetting.** The fog took the word for light. The tower went dark, and its lantern glass shattered and
  washed up along this shore: the lampshells wear it. The harbour's names went too, so the gulls forgot their calls
  and the boats lost their way. The Old Harbour sank a little more each year with no one to name its posts.
- **Feel.**
  - Sound: surf and **a buoy bell clanking off-beat** (its own sound); gull cries that stop halfway.
  - Light: always dusk, the sun a smear behind the fog.
  - Weather: drizzle, sea-spray.
  - Colours: navy water, pale sand, sea-glass green, small amber sparks of broken lantern glass.
  - Moving: the tide, which comes in and out every 90 seconds (the area's hazard).
- **Guardian: the Tide leviathan, walking form.** The bay's old guardian, a great fish that once guided boats
  home. The fog made it forget the harbour, so at low tide it hauls itself onto the flats, looking for boats to
  guide, and guards the empty water against everyone. It is the same creature as the Lantern bay pond's guardian
  fish: fishing shows its sea form, Adventure its walking form.
- **Secrets.**
  - **The sunken stair** (plan 7.1): at low tide, stone steps into the Old Harbour's customs cellar (a side map
    with chests).
  - **The beacon chain**: four dark cairns on the cliff; light each with one real card and the vault in the old
    harbour-master's house opens.
  - **The *Little Gull***: the wreck on the flats. Inside, a story page (if W6 is picked): Lou's log, last entry
    the night of the fog.
- **Ties.** The cove's tower stands across the water. **Once the player has lit it in the village (2,000 words, the Lantern Tower chapter),
  its beam sweeps across this area's sky every 12 s**, a picture only, no strength (section 8). The Wayfarers'
  caravan first left from the Old Harbour.
- **Fishing change (Lantern bay).** Its lighthouse is drawn **lit every night today, whatever the chapter**
  (pondscenes.js `lit: true`). Change it to stay **dark until the Lantern Tower chapter**, as the village's is.
  New rare "lost thing" catch: a **message bottle** (section 7.3, Tuck's children's letters).

### 4.2 Willow falls (tier 1, grove): "the garden nobody tends"
- **What it is.** The upper falls, above the Wellspring Trail. The stream that runs past the trail and into the
  Glyph's cave pool starts here: this is Wellspring water.
- **History.** It was the Muffles' **name garden**. Every plant here had its name sung by the frogs at dusk, so the
  garden knew itself. Clem's family were its gardeners (Clem says "Every flower has a name. You help me find
  them."). A **name-stone** by the pool carried the plant names, in case the frogs ever forgot.
- **Who lives there.** Thornhogs, puffcaps and lily leapers (plan 6.6). And the **Si'lat**, who moved into the
  thickets after the fog because a garden of voices was too tempting.
- **In the Forgetting.** The frogs lost the name and only croak. The plants forgot what they were and grew wild:
  hedges where paths were, moss rings everywhere. The name-stone was worn half blank.
- **Feel.**
  - Sound: **the roar of the great falls**, getting louder as you near them; croaks with no song.
  - Light: green dapple through willows; a rainbow in the spray by day.
  - Weather: village rain; mist near the falls.
  - Colours: green, teal, white spray.
  - Moving: the spray drifting, and logs floating down the current.
- **Guardian: the Si'lat.** A rival collector. She calls travellers in a friend's borrowed voice (her raid move,
  Borrowed Voice). She serves the Collector only to get close to his carriers, and steals the voices from the jars.
- **Secrets.**
  - **The cave behind the falls** (plan 7.1): the Si'lat's stash, a side room of cracked jars, each holding a voice
    instead of a word (a frog's song, a Muffle laugh). The chests are here.
  - **The hollow willow**: a way into the bramble tunnels.
  - **The name-stone** in the pool: half its names worn away. A story page beside it (W6).
- **Ties.** Its stream feeds the Glyph's cave pool. Clem's arc (7.3). The frogs' song comes back to the village
  fountain at dusk after the first win here (section 7.4).
- **Fishing change (Willow falls).** After the player's first Willow falls win in Adventure, lily leapers sit on the
  pads at dusk and the frogs **sing** (a four-note tune) instead of croaking. Lost-thing catch: **a seed packet**
  with a half-worn Muffle label (Clem's arc).

### 4.3 Ember springs (tier 2, ember): "the fires that lost their rhythm"
- **What it is.** Hot springs in ash crags under a dark cliff: teal mineral pools, lava on the far side, steam
  vents, and terraces of old **kilns**.
- **History.** The Muffles' bathhouse and their **potters' terraces**. The bath-keepers counted the vents' breaths
  in a slow song, and the vent toads breathed in time with it. The potters fired the village's cups, bowls and jars
  here. The Ifrit lived in the fire under the springs and kept the kilns hot, in a bargain for the potters' praise.
- **In the Forgetting.** The counting song went, so the toads lost the rhythm and the vents burst out of turn. Worse:
  **the Collector took the kilns.** His makings fire his jars here now. Stacks of unfinished jars stand on every
  terrace. He paid the Ifrit with the lighthouse's flame, taken the night of the fog.
- **Feel.**
  - Sound: **slow, deep breathing from the vents** (in, out); hiss and crackle.
  - Light: orange glow from below, through steam.
  - Weather: steam that rolls in banks.
  - Colours: charcoal, ash grey, ember orange, and the springs' cool teal.
  - Moving: steam banks, and the breathing vents (the hazard; their rhythm can be learned).
- **Guardian: the Ifrit.** It keeps the flame because without it the cold fog would put it out. It doesn't hate
  anyone; it is afraid of the cold. Beaten, a spark of the first flame escapes and floats off toward the sea (Ebb's
  arc, 7.3).
- **Secrets.**
  - **The lava tube** that cools while you answer (plan 7.1).
  - **The old bathhouse**: a side room; the counting song is carved over the door, half gone.
  - **The jar kiln**: the biggest kiln; a vault of the Collector's new empty jars. Breaking them is the satisfying
    part: letters pour out (plan's jar cairns are made here).
- **Ties.** Where the jars of the Archive are made. Hazel's soup pot was fired here (her line in 7.2).
- **Fishing change (Ember springs).** After the first Ifrit win, the scene's vents breathe in **a steady rhythm**
  (in, out, every 4 s) instead of at random. Lost-thing catch: **a potter's stamp** with a Muffle maker's mark.

### 4.4 Stormwatch tarn (tier 2, spark): "the watch with no one to call it"
- **What it is.** A high moor round a dark tarn under a rock wall, with ruined watchtowers, iron rods in the heather,
  and a great bell in the tallest tower.
- **History.** The Marid was the moor's own storm, free and moody. The Muffle watchmen kept a pact with it: they named
  each storm from the towers, and a named storm passed politely, striking only the iron rods. The tallest tower's
  **great bell** rang when a storm was named.
- **In the Forgetting.** The names went. The Collector caught the Marid in a bottle and set it to guard the tarn. The
  bottle has cracked a little, and it leaks wild, nameless storms. The watchmen left, and the tower rooks ring the
  bells at the wrong things.
- **Feel.**
  - Sound: **wind across the heather, and a cracked bell's clang**; thunder.
  - Light: grey-blue, white lightning flashes.
  - Weather: rain often, mist, lightning (the hazard).
  - Colours: slate, heather brown-purple, storm blue, spark yellow.
  - Moving: heather bending in the wind; clouds racing.
- **Guardian: the Marid.** It wants out. Beaten, its bottle cracks wider and a clean storm washes over the moor for the
  rest of that visit (the lightning stops striking you). It isn't free yet: freeing it is a thread for later.
- **Secrets.**
  - **The bell puzzle**: ring the three towers' bells in the order on a carved slate (game words, plan 7.1 style).
  - **The storm book**: the watchmen's list of storm names, mostly blank (a story page, W6).
- **Ties.** Tolly wants "a big bell" (7.3). The Marid's raid bottle is the same bottle.
- **Fishing change (Stormwatch tarn).** After the first Marid win, lightning strikes **the tower's rod** in the
  fishing scene instead of anywhere. Lost-thing catch: **a watchman's whistle**.

### 4.5 Crystal grotto (tier 3, stone): "the dark under the hill"
- **What it is.** Deep caves under the hills, closest of all places to the Wellspring below. The crystals grow from
  words seeping down through the rock: every crystal is a word gone hard.
- **History.** Muffle miners dug for crystal, lit by glow bats they had taught to follow their lamp-songs. The
  **Geode warden**, the oldest geode beetle, grown as big as a house, kept the deep pool where the Geode whale (the
  stone pond's guardian fish) sleeps.
- **In the Forgetting.** The lamp-songs went, the bats scattered, the miners left. Crystals stopped growing.
- **The warning.** Deep in the grotto are **fresh ink marks and a Quill knight's lines heading down**: the
  Collector's makings are digging toward the Wellspring. This is the first sign of what he really wants.
- **Feel.**
  - Sound: **drips, and a faint hum that changes note** as you walk past different crystals.
  - Light: always dark; crystal light, blue and pink.
  - Weather: none: dry air, drips.
  - Colours: deep navy, cyan, rose.
  - Moving: glow bats flitting, and their pools of light.
- **Guardian: the Geode warden.** Not the Collector's. Muddled, it guards the deep pool against everyone.
- **Secrets.**
  - **The singing crystal**: an echo-statue puzzle (plan 7.1) with crystals that ring a word.
  - **The geode chamber**: the shell of a beetle long gone, big enough to walk inside.
  - **The ink shaft**: where the makings dig down. A short side map that ends at a sealed door (later story).
- **Ties.** The Wellspring lies below. The Echo mines share a tunnel with the grotto's west end.
- **Fishing change (Crystal grotto).** After the first win, a glow bat hangs as a lantern in the fishing scene.
  Lost-thing catch: **a miner's lamp**.

### 4.6 Mistmere (tier 3, dusk): "where the wisps lost their places"
- **What it is.** The fog marsh at the edge of the Forgetting: black water, boardwalks, a ring of standing stones,
  moon lilies, blue mushrooms glowing. **It is the direction the fog first came from**: over the hills beyond it.
- **History.** The Muffles' old meeting place with the other villages: the stone ring was where the Wayfarers met,
  each stone a Waystone to a different land. Wisps were its lamplighters, each keeping one stone.
- **In the Forgetting.** The fog came this way first and never fully left. The wisps lost their stones and drift
  about, luring travellers. The **Nasnas** was a traveller crossing the marsh that night, caught at the fog's edge and
  half taken.
- **Feel.**
  - Sound: **almost none**. Sounds here are muffled: your own steps are quiet, and the music drops away. A far bell.
  - Light: dim violet; blue caps and moon lilies glow.
  - Weather: heavy fog that rolls in banks.
  - Colours: violet, black water, moon white, mushroom blue.
  - Moving: fog banks, and wisps that blink.
- **Guardian: the Nasnas.** It guards because the Collector promised it its other half "when the last word is
  jarred". The player's learning means that day never comes. That is its tragedy, and a thread for later.
- **The Forgetting itself** drifts through Mistmere as a mid-run danger (plan 8): a fog bank you must not be caught in.
- **Secrets.**
  - **The humming ring** (plan 7.1): the stone ring; answer a card at each stone.
  - **The half jar**: a jar on a stone holding a shadow shaped like half a person (sealed: the Archive arc).
  - **The drowned Waystone**: the one stone in the ring that still remembers its road: **the road to the
    Archive**. This is how the final door is found (the Archive's door in a run always rises from a Mistmere-style
    stone).
- **Ties.** The Overlook's telescope looks this way (section 8).
- **Fishing change (Mistmere).** After each Adventure guardian beaten for the first time, one wisp in the scene
  drifts back to a stone and stays there, lit (6 guardians, 6 wisps). Lost-thing catch: **a lamplighter's taper**.

### 4.7 The Sunken dungeon (tier 4): "the names under the road"
- **What it is.** The cellars under the old North Road: the Wayfarers' waystation, and below it the **Name Vault**,
  a hall where the Muffles carved the names of everyone who had gone, so they would still be said.
- **In the Forgetting.** The carved names went blank. The fog swallowed the vault's murmur of names said all at
  once and became **the Mumbler**, a thing of the fog's own: garbled speech, every name at once and none of them.
  The gargoyle spouts forgot they were spouts and flood the place (plan 6.6).
- **Feel.**
  - Sound: **a low murmur, almost words**, from somewhere ahead; dripping; chains.
  - Light: dark, braziers.
  - Colours: wet grey stone, moss, torch orange, black water.
  - Moving: water pouring from gargoyles.
- **Guardian: the Mumbler** (the fog's, not the Collector's: proof he no longer controls it).
- **Secrets.** A loose grate; the sluice gates puzzle (plan 7.1); **the name wall**, where each run one name you
  can read comes back (Odo's arc, 7.3).
- **Ties.** Odo's blank register in the hall. Lies under the road to the Lost Steps.

### 4.8 The Old fort (tier 4): "the Collector's stronghold"
- **What it is.** The Muffles' old hill fort, built to watch the road over the hills. The one place the Collector
  has taken outright: his violet banners fly from it, and his makings gather the jars here before they are carted
  to the Archive.
- **In the Forgetting.** The fort's signal horns lost their calls, and the fog filled them: they blare **Static**,
  noise where the words should be. Magpies carry his glinting banners, straw dummies shoot back, tortoises wear
  dropped shields (plan 6.6).
- **Feel.**
  - Sound: **banners snapping in the wind, and a horn's crackling noise**.
  - Light: dusk, torches.
  - Colours: grey stone, violet banners, red wax seals.
  - Moving: banners; carts of jars on the road out.
- **Guardian: Static.**
- **His study.** One room in the keep: a desk, a chair pushed back, a cup still warm, a list of jars in his careful
  hand with half the lines crossed out. He was just here: he is watching you come.
- **Secrets.** The quartermaster's ledger (a story page: how many jars have gone; the number is shocking); the map
  room, whose wall map shows the road from Mistmere to the Archive.

### 4.9 The Echo mines (tier 4): "the mines that echo the wrong thing"
- **What it is.** Collapsed tunnels with rails and timber props, joined to the Crystal grotto's west end.
- **History.** The mines echoed the miners' words back to them; echo bats learned the words and guided miners home.
  The **mine book**, a great map that redrew itself as tunnels were dug, hung at the entrance.
- **In the Forgetting.** With the words gone, the mines echo only movements. The fog filled the mine book and it
  became **the Blank Page**: a map that unwrites tunnels as you walk (some walls move).
- **Feel.**
  - Sound: **your own footsteps coming back a moment late**; rails creaking.
  - Light: lanterns, pools of yellow in the dark.
  - Colours: brown rock, rusted rails, lantern yellow, chalk white.
  - Moving: dust falling from the cracked roof.
- **Guardian: the Blank Page.**
- **Secrets.** A collapsed shaft; the miners' chalk arrows (follow them to a vault); the miners' song carved on a
  beam (a story page).

### 4.10 The Archive (final): "the Collector's house"
- **What it is.** The Word Collector's hall, in the heart of the fog beyond Mistmere: shelves rising out of sight,
  thousands of jars each glowing softly with a sleeping word, every label in his careful hand.
- **Feel.**
  - Sound: **silence, a clock ticking, and a pen scratching somewhere**.
  - Light: purple dark, lit only by the jars: every colour, faint.
  - Colours: ink black, violet, and the many-coloured glow of the jars.
  - Moving: shelves that groan; Index mites crumbling labels.
- **The fight.** The Collector, as decision 8 and plan 8 say: you break his jars, he escapes each time. His lines
  change with how much the player knows (section 8).
- **What the jars show about him.**
  - His newest jars are patched, their labels rewritten in a shakier hand: the fog is eating his work.
  - **His desk** holds three things: the jar with **his own name**, sealed; one jar holding **the Nasnas's half**;
    and an old, small jar holding one word of his mother tongue, the Old Hand, its glow almost out. He has kept it
    for fifty years, and he still doesn't remember what it means. (Story only, decision W1.)
  - On the last shelf: **the jar with the lantern girl's name**, the first Muffle name he took (Nell's arc, 7.3).
- **Freeing a jar.** Each run that beats him frees a jar: a Muffle line in the village, never strength (plan 8).

### 4.11 The Quiet Market (hidden): "the caravan in the fog"
- **What it is.** The Wayfarers' caravan, wagons in a ring with lanterns, stopped in a clearing in the fog. The fog
  clock stops here.
- **Who.** **Hollin**, an old road-singer who leads them. **Lark and Wick**, Tuck's children: Lark sings (the only
  singing anywhere in the fog), Wick trades. Others come and go.
- **What they do.** They have walked the fog since the night it came, picking up lost things to take home. But they
  are ashamed to go back until they bring something worth the leaving. They trade relics and items for loose letters.
- **Feel.** Sound: **Lark's song**, soft, from the middle of the ring. Light: warm lantern gold. Colours: wagon red,
  canvas cream, lantern gold against violet fog.
- **Ties.** Tuck's arc (7.3); Fen used to travel with them.

### 4.12 The Lost Steps (hidden): "the road beyond the Overlook"
- **What it is.** Not the North Road steps (those are found in the village at 1,000 words). These are the **old
  pilgrim steps that go on past the Overlook**, up into snow, toward the hills the fog came over. Their sealed door
  turns up in runs once the player knows 1,000 words (the owner, 2026-12-13; 12.9).
- **History.** Muffles climbed them to a **washing shrine** where travellers rinsed words that had gone muddled.
  Oro climbed them when he was young.
- **In the Forgetting.** Wisps sit on every step. The shrine still works: here you can wash a Fog-touched item clean
  (plan 4).
- **Feel.** Sound: **wind over snow, and small wisp chimes**. Light: white and cold blue. Colours: snow, grey stone,
  violet wisps.
- **Ties.** The Overlook's telescope shows these steps once you have found them (section 8). This also fixes the
  overlap the lore check flagged: the plan's "North Road's lost stairs" duplicated steps the village already opens.

### 4.13 More places, later
The gym arenas already have themes with no story yet. Each could become a tier-4 area when the run grows:
- **Frostbell pass** (snow): the pass the Collector first crossed, his footprints still frozen in it.
- **Saltglass dunes** (desert): where the Old Hand's grey city stood, now dunes of glass-hard sand with letters in
  them. His story's beginning, for a very late loop.
- **The Drowned orchard** (meadow, flooded): the Wayfarers' first stopping place, where Fen learned the lute.

---

## 5. Items: 85 in six tiers

This grows the plan's starter list (5.3: 46 items plus Echo examples) to **85**, the "about 80" the plan aims for:
25 Common, 24 Uncommon, 15 Legendary, 9 Guardian, 6 Fog-touched, 6 Echo. Items 1-16 are the 16 already in the game
(adventure.js); the rest are new or from the plan. Stacking words are the plan's (5.2): **adds up**, **less each
time** (never reaches 100%), **multiplies**. Every number is a placeholder for the plan's simulation (section 12).

**Each item has a one-line lore note** for the Item book (written for all 18 languages when built). The notes tie
items to Muffles, places and foes, so the Item book becomes a second way to read the world.

**Checked against the owner's rules:** no item gives coins or anything outside the run; no item lowers the 5 real
cards a Waystone needs, answers a card for you, or skips one; hint cards only ever help **game-word battle
questions**, never real cards; nothing is sold; items belong to the run, never mark a creature.

### 5.1 Build families (why runs feel different)
Items are written to fall into families that combine. A run becomes "a fire run" or "a garden run" depending on what
turns up, as in Risk of Rain 2:

| Family | Plays like | Core items |
|---|---|---|
| **Bonfire** | set foes burning, make burning worse | Tinder pouch, Lamp oil, Kiln brick, Ember heart, Ifrit cinder, Echo of the tinder |
| **Garden** | make healing ground and stand in it | Moss seed, Wet moss, Spring water, Root boots, Muffle mittens, Thornwreath, Seed of thorns |
| **Relay** | swap creatures often; each swap is a weapon | Tide shell, Relay ribbon, Miner's chalk, Second wind, Leviathan wake |
| **Choir** | right battle answers in a row power everything | Fen's lute string, Glyph chalk, Choir stone, Wellspring drop, Scholar's quill |
| **Storm** | chain hits, lightning, stuns | Watchman's whistle, Static coil, Bell clapper, Storm crown, Marid stopper, Tower bell |
| **Hoard** | carry letters instead of spending them | Geode shard, Moth jar, Bargain ribbon (and the choice of when to spend) |
| **Hunter** | strike in a foe's warning moment, then move | Gull's cry, Herald's horn, Quick sandals, Lucky feather, Half shadow |
| **Light** | see more, find more | Trail map, Fog lantern, The lantern girl's lantern, Map of every road, Firefly jar |

### 5.2 Common (25), white
| # | Item | What it does | Stacks | Lore note |
|---|---|---|---|---|
| 1 | Pebble charm | +6% attack | adds up | A river pebble on a cord, smooth from a hundred years of thumbs. |
| 2 | Thick hide | +8% health | adds up | Tanned by Suri's mother. "Thick hide, warm heart." |
| 3 | Quick sandals | +7% walking speed | adds up | Woven of willow grass. They remember every road they walked. |
| 4 | Lucky feather | a chance to dodge a foe's attack | less each time | A fog gull's feather, from before it forgot its call. |
| 5 | Whetstone | held (heavy) moves fill faster | less each time | From the Ember springs kilns. It sharpens a move the way you sharpen a word: by use. |
| 6 | Cooling leaf | moves ready again sooner (cooldowns × 0.94) | multiplies | A willow leaf that is always wet with spray. |
| 7 | Tinder pouch | 8% chance a hit sets the foe burning | adds up | Ebb keeps one for the lamp. This is her spare. |
| 8 | Tide shell | a creature swapping in gets a shield of 10% health | adds up | Hold it to your ear: the sea says your name. |
| 9 | Moth jar | picking up letters heals 1% | adds up | The moths in it eat dust, not words. Clem says they're friends. |
| 10 | Muffle scarf | the first hit after 6 s untouched does less | less each time | Mae knitted it. "Wear a scarf!" |
| 11 | Root boots | standing still for 1 s: +10% defence | adds up | Clem's garden boots. Stand still long enough and they sprout. |
| 12 | Hint pouch | hint cards turn up 25% more often in battle questions | adds up | Tuck's secrets, sewn shut. Only a hint gets out. |
| 13 | Ink drop | foes you hit take +5% from you | adds up | The Collector's own ink. It marks whatever it touches as owned. |
| 14 | Trail map | the map shows satchels and the Waystone; from 2 copies, foes too | adds up | Drawn by Lou, long ago, before he stopped walking. |
| 15 | Kettle | heal 8% after each foe you beat | adds up | Tuck's old travel kettle. It still whistles the first notes of a song. |
| 16 | Bright button | beaten foes sometimes drop an item | less each time | Off Bo's herald coat. Magpies follow it anywhere. |
| 17 | Waybread | +10% health until the end of the area, each time a Waystone wakes | adds up | Pip's travel loaf. Not burnt. Mostly. |
| 18 | Firefly jar | a firefly circles you and nips the nearest foe for 15% of your attack every 2 s | adds up (one more firefly) | Caught at Willow falls at dusk. Let it go when you're home. |
| 19 | Lantern wick | the first move of each fight does +40% | adds up | A spare wick for the cove's tower. It wants to be lit. |
| 20 | Soup flask | once a fight, under 30% health: heal 15% | adds up | Hazel's soup. "Hungry? Of course you are." |
| 21 | Bell clapper | +12% against foes that are slowed, rooted or stunned | adds up | From a Stormwatch bell. It rings on anything that holds still. |
| 22 | Fen's lute string | each right battle answer in a row: +3% speed, up to 5 | adds up | Fen broke it the night of the fog. It still hums when you're right. |
| 23 | Wet moss | while standing on healing ground, cooldowns run 10% faster | multiplies | Pick it by the falls. It never dries. |
| 24 | Miner's chalk | a creature swapping in starts with its held move 25% full | adds up | Muffle miners chalked arrows home. This stub still points somewhere. |
| 25 | Seed of thorns | beaten foes leave a bramble patch that slows other foes | adds up (bigger patch) | Thornhog seeds. They grow wherever something stops. |

### 5.3 Uncommon (24), green
| # | Item | What it does | Stacks | Lore note |
|---|---|---|---|---|
| 26 | Echo bell | held moves ring again 0.5 s later for 20% | adds up | The Echo mines' bell. It answers a moment late. |
| 27 | Thorn vest | 15% of the damage you take goes back to the foe | adds up | Grown, not sewn. Suri won't touch it. |
| 28 | Second wind | when a creature faints, the next comes in with a 20% shield | adds up | A Wayfarer's whistle: one blow and someone comes running. |
| 29 | Glyph chalk | each right battle answer draws a glyph; 5 glyphs make your next move a free held one | fewer glyphs needed (5, 4, 3...) | Muffle letters drawn on a paw. They light when you're right. |
| 30 | Wanderer's lantern | +1 hint card at the start of each fight; picking one up heals 5% | adds up | Every Wayfarer carries one. The light is for the next traveller. |
| 31 | Fog lantern | clears the fog wider round you; seals show what they hold | adds up | Its glass was ground at the Crystal grotto. Fog doesn't like crystal. |
| 32 | Herald's horn | after a won fight: +25% speed and attack for 6 s | longer each copy | Bo's second-best horn. "Listen! Listen!" |
| 33 | Spring water | healing ground heals double; burning ground hurts half | multiplies | Wellspring water, carried in a gourd. |
| 34 | Wayfarer's pack | 10% chance a small chest holds two items | less each time | Wick's old pack, patched many times. There is always room. |
| 35 | Bargain ribbon | forges and carts cost 15% fewer letters | less each time | Tied on by Hollin. "For a friend of the road." |
| 36 | Static coil | hits arc to a second foe in reach | adds up | A spring from the fort's signal horn. It still crackles. |
| 37 | Moss seed | beaten foes leave a small moss ring that heals you 3% a second for 5 s | adds up | A puffcap gave it, once the fog had left it. |
| 38 | Lily pad | water doesn't slow you; standing in water gives +15% defence | adds up | A lily leaper's gift. Step lightly. |
| 39 | Kiln brick | burning foes take +25% from held moves | adds up | Still warm. It has been warm for a hundred years. |
| 40 | Watchman's whistle | every 10 s, your next hit calls a small bolt of lightning for 60% | adds up | Storms came when the watchmen called. Some still do. |
| 41 | Relay ribbon | a creature swapping in gets +30% attack for 3 s | adds up | Lune and Sol race with it on festival days. Lune always wins. Almost. |
| 42 | Geode shard | +1% defence for every 10 letters you carry, up to +20% | adds up (higher limit) | Geode beetles grow their shells from what they eat. So do you. |
| 43 | Gull's cry | foes in their warning moment take +30% | adds up | Gulls cried to warn the boats. Now it warns you. |
| 44 | Toad's breath | every 4 s you breathe out: foes next to you are pushed back and take 30% | adds up | Ember springs keeps time this way. In, out. |
| 45 | Storybook page | each hit with a different element from your last: +5% attack, up to 6 | adds up | Every story needs more than one kind of hero. |
| 46 | Wax boots | ink, brambles and burning ground slow and hurt you half as much | less each time | Dory's boatyard boots, waxed against everything. |
| 47 | Lamp oil | when a burning foe is beaten, the burn jumps to the nearest foe | adds up (one more jump) | The lighthouse's oil. It loves to share. |
| 48 | Tolly's hand bell | when the guardian comes, it takes +15% for 10 s | adds up | "News! News!" Even a guardian stops to listen. |
| 49 | Muffle mittens | all healing you get is 20% stronger | adds up | Warm hands mend faster. |

### 5.4 Legendary (15), red (shown in Legendary gold)
| # | Item | What it does | Stacks | Lore note |
|---|---|---|---|---|
| 50 | Phoenix plume | once an area, a fainted creature gets up with 40% health | +1 use a copy | Shed by the Phoenix fish of the hot spring, once a century. |
| 51 | Storm crown | every 4th hit calls lightning for 150% | +100% a copy | The watchmen's captain wore it on the tallest tower. |
| 52 | Leviathan scale | +40% health; hits smaller than 5% of your health do nothing | adds up | One scale of the bay's old guardian. It is warm, like a hand. |
| 53 | Scholar's quill | every real card you answer this run gives +2% to all stats (up to 30 cards a run) | +2% a copy | The pen the Collector wrote his first list with. It prefers you. |
| 54 | Twin shadow | each move also fires a copy at 60% | +30% a copy | A Nasnas's missing half is out there. Is this it? |
| 55 | Ember heart | burns tick twice as fast | multiplies | What's left of an ember tick's coal bed, and still beating. |
| 56 | Seed of ages | heal 1.5% a second in fights | +1% a copy | From the oldest willow at the falls. It has seen everything. |
| 57 | Moon halo | once a fight, under 25% health, time slows for 2 s | longer each copy | Moon lilies close round you like a hand. |
| 58 | The lantern girl's lantern | a ring of light round you: foes in it take +20% and can't hide in fog; the fog clock runs 15% slower | adds up | She held it all night on the rocks. Every boat came home. |
| 59 | Choir stone | each right battle answer heals your whole team 3%, waiting creatures too | adds up | A stone from the singing hall's floor. It still hums along. |
| 60 | Thornwreath | brambles you make also root foes for 1 s, and you grow brambles as you walk | longer root each copy | The Si'lat wore it to call the thickets. She will want it back. |
| 61 | Tower bell | every 10 s it rings: all foes in sight are stunned 0.5 s and take 50% | adds up | The great bell of Stormwatch. Tolly dreams about it. |
| 62 | Wellspring drop | each right battle answer makes every move ready 1 s sooner | adds up | A drop of the water the first words rose from. |
| 63 | Name tag | the first foe you meet in each area is named: it takes double damage and drops an extra item | +1 named foe a copy | A blank Muffle name tag. Write a name on it, and it remembers. |
| 64 | Map of every road | the Waystone shows on the map from the start; each area's first chest costs no letters (it still takes its real card) | adds up (one more free chest) | Lou's great map. Kip has been looking for it for years. |

### 5.5 Guardian (9), yellow: one for each guardian
| # | Item | Guardian | What it does | Lore note |
|---|---|---|---|---|
| 65 | Si'lat thorn | the Si'lat | every 8 s, a hit roots the foe for 1 s | It calls your name in her voice. Don't answer. |
| 66 | Ifrit cinder | the Ifrit | held moves leave a patch of fire | A crumb of the first flame. It wants to go home to the tower. |
| 67 | Marid stopper | the Marid | held hits stun briefly | The bottle's stopper. The storm inside is listening. |
| 68 | Half shadow | the Nasnas | after a dodge, unseen for 1.5 s | Half of something, looking for its other half. |
| 69 | Leviathan wake | the Tide leviathan | swapping in sends a wave that pushes foes away and slows them | The bay remembers which way is home. |
| 70 | Geode core | the Geode warden | +20% defence; crystals throw shots back | The warden's oldest crystal. A word has gone hard inside it. |
| 71 | Mumbler's tongue | the Mumbler | foes near you sometimes lose their move in the middle of the warning (10%) | Garbled on purpose. |
| 72 | Static's horn | Static | 15% chance a hit muddles a foe: it fights another foe for 2 s | Noise, pointed the other way. |
| 73 | Blank margin | the Blank Page | once a fight, the first hit you take is unwritten (it never happened) | A page with nothing on it can't be hurt. |

### 5.6 Fog-touched (6), violet: strong, with a price
From a Fog altar (plan 5.3: you study one of your own hardest words as a real card; right or wrong, you take it).
| # | Item | Gift | Price | Lore note |
|---|---|---|---|---|
| 74 | Collector's jar | +50% attack | battle questions give 3 s, not 5 | Empty. It wants to be full. |
| 75 | Hollow bell | all healing × 2 | ground never heals you | It rings with no sound. |
| 76 | Glass lantern | double damage | half health | Bright, and very easy to break. |
| 77 | Whispering map | the whole area is shown | chests cost 50% more letters | It tells you everything, and asks a little too much. |
| 78 | Hush stone | foes can't use their other move | nor can you | A hush moth's egg, cold as a coin. |
| 79 | Unwritten page | +2% attack for every foe beaten this run, with no limit | the fog clock runs 30% faster | Pages fill. So does the fog. |

### 5.7 Echo (6), purple: a later phase
From the Collector's broken jars in tier 3 and later. Taking one **turns every copy of its partner into it**.
| # | Item | Replaces | What it does | Lore note |
|---|---|---|---|---|
| 80 | Echo of the pebble | Pebble charm | every 5th hit does +60% | The pebble, remembered wrongly, and better. |
| 81 | Echo of the feather | Lucky feather | a dodge sends the hit back | The gull remembered its call, and now it shouts. |
| 82 | Echo of the kettle | Kettle | heal 2% for each foe still left in the area | The kettle whistles for everyone still out there. |
| 83 | Echo of the scarf | Muffle scarf | after 6 s untouched, your next hit does +100% | Mae's scarf, knitted in a jar. Tighter. |
| 84 | Echo of the firefly | Firefly jar | fireflies stop biting: each heals 1% every 2 s, and from 3, they light secrets near you | Let it go, and it comes back brighter. |
| 85 | Echo of the tinder | Tinder pouch | hits no longer set burning by chance, but held moves always do, and burns last 3 × longer | One spark, kept a long time. |

### 5.8 Relics (the one-button equipment, decision 10)
The plan's six (Brazier flask, Storm bottle, Fog bell, Muffle whistle, Hourglass, Rope), plus two:
- **Clem's watering can**: grows a healing moss ring under you for 6 s. "Water, and wait."
- **Tolly's big bell**: rings; every foe in reach stops its attack for 2 s. "Ding!"

---

## 6. Where the flashcards fit into the story

The learning is not a toll on the way into the story. In this world, **reviewing a word is how a word is saved**
(section 1), so every real card in Adventure is the player doing the one thing the Collector says can't be done.

| What the player does | What it is in the story |
|---|---|
| Answers a real card | **Kindles** a word: says it, so the fog can't hold it. Any honest answer counts (plan rule): a word you got wrong and looked at is still a word you used. |
| The **energy shield** while answering | Your kindled words, shining round your creature. The fog can't touch a word being said, so while you answer, nothing can touch you. Teal, the colour of a remembered word. |
| The fog clock stops while answering | The fog can't move against a spoken word. |
| **5 cards wake a Waystone** | The road-stone hears real words again and remembers its road's name. Letters can't wake it: letters alone are not a word. |
| A **satchel**: letters + 1 real card | The letters pay the lock (Muffle locks were always worked with letters); the word you answer turns the key. |
| A **Fog altar**: one of your hardest words | The fog loves the words you keep forgetting: they are half asleep in you. Facing one is facing the fog. Right or wrong, you studied it, and that is the price. |
| **Scholar's quill** (+2% per real card) | The Collector's own first pen, which "prefers you": it works better for someone who uses words. |
| Loose letters | Crumbs of sleeping words. They open locks, never wake anything, and fade at the run's end. |
| **Battle questions** (game words) | Practice. Hint cards help with these only. They are the creature's own fight, not the words' rescue. |
| Words you know outside Adventure (the Glyph chapters) | Change what the world looks like (section 8), never how strong you are. |
| Beating the Collector | You break jars, and a jar's word goes home to the village as a Muffle line. The word still only wakes in *you* when you learn it. |

**The Collector's argument, said in the fight** (his lines change with how many of the 3,000 words the player knows;
simple English, for all 18 languages):
- under 500: "Careless. You will lose them. Everyone does."
- 500 to 1,499: "You keep them in your head? Heads forget. Jars don't."
- 1,500 to 2,999: "So many. And still you say them every day. Why?"
- 3,000: "They are not asleep in you at all. ...How?"
- When he escapes (plan 8): "Words always find their way home... but I collect faster."

---

## 7. How the village comes alive

### 7.1 How it works in code (small)
- **New conditions for Muffle lines.** Today a line can wait for a time, season, festival, a word count or "after
  <quest arc>". Add **`adv <flag>`** (true once the flag is set) and **`before adv <flag>`** (true until it is).
  Adventure sets the flags in the game profile:
  - `seen-<area>`: entered the area once (shore, willow, springs, tarn, grotto, mere, dungeon, fort, mines, archive)
  - `clear-<area>`: woke its Waystone once
  - `guardian-<id>`: beat that guardian once (leviathan, silat, ifrit, marid, warden, nasnas, mumbler, static, blank)
  - `collector-1`, `collector-3`, `collector-10`: beat the Word Collector that many times
  - `market`, `lark`, `steps`: found the Quiet Market, talked to Lark there, found the Lost Steps
  - arc flags from 7.3 (`lou-map`, `names`, `first-flame`, `big-bell`, `name-jar`)
- Flags are the player's own, never sent anywhere, never shown to friends, never ranked.
- **Rumours** are simply lines with `before adv <flag>`: a Muffle hints at a place; once you have been, the same Muffle
  reacts instead. So the village's talk changes as the player explores.

### 7.2 Lines to add to `game/muffle-lines.txt` (ready to paste; the sync gives ids and the 17 other languages)
Simple English, like every Muffle line.
```
## Adventure: Lantern bay shore
[Lou | square, bench | before adv seen-shore | looking at the sea] "Past the cove there is an old harbour. My boat is there. Was there."
[Lou | square, bench | adv seen-shore | looking at the sea] "You went past the cove? Did you see my boat? The Little Gull."
[Nell | pier | adv guardian-tide_leviathan | watching the bay] "The big fish walked on the sand? Hm. It is looking for boats."
[Dory | cove | adv seen-shore | at the boatyard] "The old harbour! One day my boat will go there."

## Adventure: Willow falls
[Clem | cove | before adv seen-willow | watering the flowers] "Up the falls was the old garden. Every plant had a name there."
[Clem | cove | adv seen-willow | watering the flowers] "The frogs at the falls... do they still sing? No? Oh."
[Wren | market, flower stall | adv guardian-silat | putting flowers in water] "Someone calls you in the woods? In a friend's voice? Don't answer."
[any square Muffle | square | adv clear-willow, evening | listening] "Listen! The frogs are singing again."

## Adventure: Ember springs
[Hazel | market, cook pot | before adv seen-springs | stirring the soup] "My pot is from the hot springs. The best pots. The best soup."
[Hazel | market, cook pot | adv seen-springs | stirring the soup] "You saw the old kilns? Someone makes jars there now. Not soup jars."
[Ebb | cove | adv guardian-ifrit | polishing her lantern] "The fire spirit has our old flame? It is cold without it. Poor thing."

## Adventure: Stormwatch tarn
[Tolly | cove | before adv seen-storm | ringing the hand bell] "On the moor there is a big bell. A BIG bell!"
[Tolly | cove | adv seen-storm | polishing the hand bell] "You saw the big bell? Is it bigger than me? Ding!"
[Bo | hall, door | adv guardian-marid | at the door] "A storm in a bottle! Listen! Listen! That is a story."

## Adventure: Crystal grotto
[Bix | market, bench | adv seen-grotto | half asleep] "Under the hill... the miners sang. Zzz. Then, quiet."
[Kip | square | adv seen-grotto | drawing a map] "Crystals that sing? Can I have one? Please?"
[Oro | story circle | adv seen-grotto, night | by the fire] "Someone is digging under the hill. Toward the spring. Hm."

## Adventure: Mistmere
[Mae | square | before adv seen-mere | knitting] "The marsh is where the fog came from. Don't go. Well... not alone."
[Mae | square | adv seen-mere | knitting] "You went to the marsh! Did you eat? Sit down!"
[Lune | square | adv guardian-nasnas | resting after the dance] "Half a person, hopping? Sol, don't laugh. It is sad."

## Adventure: the Sunken dungeon, the Old fort, the Echo mines
[Odo | hall, counter | adv seen-dungeon | turning the blank pages] "A wall of names under the road? Bring me one. I will write it."
[Odo | hall, counter | adv names | writing in the book] "One more name in the book. We start again. Three. Four."
[Bo | hall, door | adv seen-fort | at the door] "The old fort! The heralds learned to shout there. Now he lives there."
[any hall Muffle | hall | adv seen-fort | in the hall] "His banners are purple. Our banners are better."
[Sol | square | adv seen-mines | resting after the dance] "In the mines your voice comes back. Slowly. Together."
[Marlo | market, fruit stall | adv seen-mines | selling fruit] "The mines? My uncle was a miner. He ate many apples."

## Adventure: the Archive and the Word Collector
[Tuck | tavern | adv seen-archive | leaning on the bar] "Jars! I told you! Didn't I tell you? Shh."
[Oro | story circle | adv collector-1, night | by the fire] "So you met him. He was our guest once. A quiet guest."
[any square Muffle | square | adv collector-1 | looking at the fountain] "A word came home last night. I heard it."
[Pip | market, bread stall | adv collector-1 | baking] "You beat the Word Collector? I made you a loaf! Is it burnt?"
[Oro | square | adv seen-archive, evening | walking with his staff] "He is in his house of jars. Far, far away."

## Adventure: the Quiet Market and the Lost Steps
[Tuck | tavern | adv market, evening | keeping the lamp in the window] "A caravan in the fog? Who was there? What did they look like?"
[Tuck | tavern | adv lark | keeping the lamp in the window] "Lark sings? Still? ...Thank you. Sit. Have some tea."
[Fen | square | adv market | tuning the lute] "Hollin's caravan! I walked with them. Lark taught me this song."
[Oro | story circle | adv steps, night | by the fire] "The steps past the Overlook. I climbed them when I was young. Cold!"
[Kip | square | adv steps | drawing a map] "Past the Overlook! Grandpa said nobody can. You did!"
[Lou | square, bench | adv lou-map | looking at the sea] "Kip found my old map? Then I will walk again. A little."
```

**Three new Old Oro stories** for the Story Circle (they take turns with the first three, as today):
```
## Story circle: Oro's story 4, the quiet guest (adv seen-archive)
"Long ago, a guest came over the hills. Tall. Quiet."
"He wrote down every word we said. Every one."
"His people had a language once. Then only he spoke it. Then nobody."
"He said: 'No word will ever be lost again.' He was so sad."
"Then the fog came. And he was gone, with our words."
"Not a bad man, I think. A sad one, who forgot how words live."

## Story circle: Oro's story 5, the old ones (adv guardian, any two)
"Before us, the wild places had their own spirits."
"A storm on the moor. A fire under the springs. A voice in the thickets."
"We gave them kind names, and they let our boats and roads pass."
"He put them in bottles, and paid them with our things."
"Some want to be free. Some are only afraid of the cold."

## Story circle: Oro's story 6, the road-singers (adv market)
"Not every Muffle stays at home."
"The road-singers walked from village to village with new words."
"The night of the fog, they were on the road. Tuck's children too."
"They walk in the fog still, picking up lost things."
"They are ashamed to come home with empty hands."
"Tell them: empty hands are fine. Come home."
```

**Lines to change** (the lore check found the square has a fountain now, not a well, since 2026-11-29):
- Lou: "Good night, old well." → "Good night, old fountain."; his spot "bench by the well" → "bench by the fountain".
- Lune: "Race you to the well! I win!" → "Race you to the fountain! I win!"
- Oro: "The Word Collector... where is he now? Who knows?" → add `before adv seen-archive`, so the new line above
  takes over once the player has been to the Archive.
- Nell: "Look. The tower. Still dark." → add `under 2000` (the Lantern Tower chapter, at 2,000 since 2026-12-13), so she stops saying it once the tower is lit.
- HANDOFF: the canon's "the Word Collector does not appear in the game" → "appears only in Adventure's Archive".
- Who Lou is: Kip says "Grandpa says the fog still hides the old steps". This file makes **Lou Kip's grandpa** (and Mae
  Lou's daughter), which needs no line changed, only the arc in 7.3.

### 7.3 Villagers whose stories go on across runs
Each arc moves one step when the player does something in Adventure; each step is a line or two, sometimes a small
change to the village. None gives strength or coins. They are listed in the order to build them (W5).

1. **Lou and Kip: the old walker.** Lou was a fisher and road-walker who stopped after the fog. He sits by the
   fountain and misses the sea.
   - Steps: see the *Little Gull* on the shore → Lou asks about it. Find **Map of every road** in a run → `lou-map`:
     Kip brings it to him. Three cleared areas later → Lou walks to the cove pier and fishes there in the evenings
     (he moves: a real change in the village).
   - Mae's fear eases at the same time: her wisp warning gives way to "You came back. Good. Eat."
2. **Tuck's children: Lark and Wick.** They left with the Wayfarers on the night of the fog.
   - Steps: Tuck's rumours → a **message bottle** caught at Lantern bay (a letter from Lark: "We are well. We are
     ashamed.") → meet them at the Quiet Market (`market`, `lark`) → Tuck's lines change.
   - The end: when the player has met Lark three times and the village has Songs Return (500 words), **Lark and Wick
     come home for a festival**: Lark sings in the tavern that Sunday, and from then on she is in the tavern in the
     evenings. The singing hall sings again, a little.
3. **Ebb and the first flame.** The Ifrit holds the tower's first flame.
   - Steps: beat the Ifrit → a spark escapes (Ebb's line). Beat it 3 times → `first-flame`: the spark finds its way
     to the cove; Ebb sets it in the lamp beside the new light. The tower's beam turns a warmer gold (a picture only).
4. **Odo's register.** The fog took every name in the hall's book.
   - Steps: see the name wall in the Sunken dungeon → each run that reads a name there gives `names` +1 → Odo writes
     it back, and the book's pages fill (a visible page count on his counter, the hall's own).
5. **Clem's name garden.** Willow falls' name-stone, half worn.
   - Steps: find the name-stone → Clem asks for the names → each Willow falls win, one flower in the cove garden gets
     its Muffle-glyph label back (it shows as a real word if the player knows that word).
6. **Tolly's big bell.**
   - Steps: see the Stormwatch bell → beat the Marid 3 times → `big-bell`: Dory and Tolly hang a bigger bell in the
     cove (a picture change; Tolly's lines get louder).
7. **Nell and the lantern girl's name.** The first Muffle name the Collector took.
   - Steps: Nell's quest (exists) → beat the Collector 10 times → `name-jar`: the jar with the lantern girl's name is
     freed. **Lantern night** in the cove: everyone gathers at the lighthouse at dusk; Nell says the name for the
     first time: "Lumi." (Named 2026-12-11, 2.2.)

### 7.4 Events in town after big moments
One-time scenes the next time the player goes outside, then a small lasting change:
| Moment | The scene | What stays |
|---|---|---|
| First run ended, any result | Kip runs up, then Mae: "You came back!" | Kip's **map board** appears by the fountain; each new area seen adds a line to it |
| First Waystone woken | Tolly rings the cove bell; "News! News!" | nothing |
| First win in an area | its Muffle line plays at once | a **souvenir** in the village: Willow falls, frogs on the fountain at dusk; Lantern bay shore, a lit buoy in the bay; Ember springs, Hazel's pot glows; Stormwatch tarn, a rook on the hall roof; Crystal grotto, a glow bat in the tavern rafters; Mistmere, moon lilies in the fountain |
| First time beating the Word Collector | **Jar night**: at dusk the Muffles gather at the fountain, the freed jar is opened, its glow rises, Fen plays | a string of small lanterns over the square; one more each later win (up to 20; private to the player, never compared) |
| Quiet Market found | Tuck stands at the window with the lamp | the lamp in the tavern window, lit every night |
| Lark and Wick home (7.3 arc 2) | a festival song in the tavern | Lark in the tavern evenings |

### 7.5 Who each Muffle is (the owner, 2026-12-11, with W5: "each muffle should be different and have some background, story and motives")
Today a Muffle's lines are its own few plus its place's shared "any Muffle" lines, so everyone at the market says
"The apple is red and the banana is yellow", and some own lines miss the character (Bo, the loud herald, says the
same polite things as Odo). The fix: every Muffle has the profile below, every line is said by one Muffle only, and
it is written in that Muffle's voice. The lines stay short, everyday and simple (the learner reads them), so a voice
comes from *how* a Muffle talks (questions, orders, jokes, counting, sighs) as much as from what it talks about.
Relations: Lou is Mae's father and Kip's grandpa; Ebb is Nell's great-aunt, and both descend from the lantern girl
(her name is **Lumi**, 2.2, said by nobody until Lantern night); Lune and Sol are twins; Tuck is
Lark and Wick's father.

Each profile: **who**, **past**, **wants**, **voice** (the rule every line keeps), **the Forgetting and the
Collector**, **places** (the Adventure areas it talks about).

**The market**
- **Marlo** (grocer, fruit stall). *Who:* the village joker, round and loud, sells fruit and bad puns. *Past:* his
  uncle was a miner in the Echo mines and came home after the fog with no songs, only silence; Marlo decided then
  that if the words were gone he'd at least keep the laughing. *Wants:* one real laugh out of Ebb. *Voice:* jokes,
  riddles, "Ha!", talks to his fruit as if it were people. *The fog:* makes jokes about it so the children aren't
  afraid; never jokes about the Collector. *Places:* the Echo mines (his uncle), Ember springs ("hot rocks, hot
  apples?").
- **Suri** (tailor, cloth stall). *Who:* sharp-eyed and exact, fixes everyone's hood whether they asked or not.
  *Past:* the night of the fog her best friend Hollin left with the Wayfarers in a hood Suri had sewn crooked; she
  has never sewn a crooked stitch since. *Wants:* to give Hollin a perfect hood when the caravan comes home; she
  sews one for every traveller who left and keeps them in a chest. *Voice:* short orders and small fixes: "Hold
  still." "Turn." "Better." *The fog:* hates untidy things, and the fog is the untidiest thing there is; she doesn't
  trust the Collector *because* he was so neat. *Places:* the Quiet Market (Hollin), Mistmere.
- **Pip** (baker, bread stall). *Who:* the anxious baker, kind, says sorry for everything. *Past:* burned the
  festival loaf the first year after the fog, when nobody could remember the bread song that timed the oven.
  *Wants:* a festival loaf that isn't burnt (the pip-loaf quest), and to remember the bread song. *Voice:* questions
  and apologies: "Is it OK? Sorry!" *The fog:* frightened of it, frightened of everything; brave once, for a loaf for
  you when you beat the Collector. *Places:* Willow falls' old garden (grain once grew there).
- **Wren** (florist, flower stall). *Who:* shy, whispers, gives flowers instead of talking. *Past:* the summer after
  the fog she walked up to Willow falls and heard her brother's voice calling from the thicket; she nearly followed
  it, and ran home instead. It was the Si'lat. *Wants:* never to hear that voice again, and for nobody else to
  answer it. *Voice:* whispers, "Shh", two or three words at most, ends lines with "for you". *The fog:* quiet about
  it; flowers don't need names, she says (Clem disagrees). *Places:* Willow falls (the voice).
- **Hazel** (cook, big pot). *Who:* gruff, feeds everybody, shows love only through soup. *Past:* her family were
  the bath-keepers of Ember springs who counted the vents' breaths; her pot was fired in the springs' kilns, the last
  pot made there before the fog. *Wants:* everyone fed, and to see the springs once more. *Voice:* the fewest words
  of anyone: orders about eating. "Sit." "Eat." "More?" *The fog:* "Fog is cold. Soup is hot. Done." She is angry the
  kilns make jars now. *Places:* Ember springs.
- **Bix** (on the market bench, eating). *Who:* the sleepy one, always eating or napping. *Past:* he was the village's
  night watchman, who walked the square calling the hours, and the night the fog came he fell asleep on his bench.
  Nobody blames him; he blames himself, and he never sleeps at night any more, only all day. *Wants:* to stay awake
  one whole night and see the fog come back, so he can call out in time. *Voice:* half-asleep, "Zzz", food; very
  rarely, at night, wide awake and serious. *The fog:* "I was the watchman. I slept." *Places:* the Echo mines (the
  miners sang him to sleep as a boy).

**The tavern**
- **Tuck** (barkeep). *Who:* the gossip, loves a story more than tea. *Past:* ran the singing hall; his children
  Lark and Wick left with the Wayfarers the night of the fog, and he talks all day so he won't think about it.
  *Wants:* news, any news, of his children (the tuck-hall quest, then the Lark and Wick arc). *Voice:* questions,
  secrets and "Shh!": "Did you hear?" He won't say his children's names until you have met them. *The fog:* the
  first to say the Collector keeps words in jars, and proud of being right. *Places:* the Quiet Market, the Archive.

**The hall**
- **Bo** (herald, at the door). *Who:* loud, proud, sure every day is the biggest day. *Past:* trained as a herald at
  the Old fort, where the heralds learned to shout across the moor; after the fog his big voice was the only one
  left that could still call people together. *Wants:* the hall full and famous again, and to be the loudest herald
  ever. *Voice:* SHOUTS, announcements, "Listen! Listen!", calls everything great. *The fog:* sees the Collector as a
  rival herald with worse banners. *Places:* the Old fort, Stormwatch tarn (a storm in a bottle "is a story!").
- **Odo** (custodian, at the counter). *Who:* precise, dry, keeps the hall's register. *Past:* the fog took every name
  in the book, every champion who ever stood in the hall; he has started it again from page one. *Wants:* the book
  full of names again (his register arc). *Voice:* counts, forms and rules: "Name, please. One. Two." Never an
  exclamation. *The fog:* cold, quiet anger at the Collector, the only Muffle who is truly angry. *Places:* the
  Sunken dungeon (the wall of names).

**The pier**
- **Nell** (fisher). *Who:* says little, notices everything. *Past:* the lantern girl was her grandmother's
  grandmother; her family kept the tower's light until the night it went out. *Wants:* the tower lit (the
  nell-lantern quest), and one day to say Lumi's name aloud. *Voice:* "Hm.", short calm sentences
  about the sea, never a question. *The fog:* watches it like weather; certain it will lift. *Places:* Lantern bay
  shore (the leviathan "is looking for boats").

**The square**
- **Kip** (child, walks about). *Who:* the curious one, all questions, collects things. *Past:* born after the fog,
  so he has never heard the village sing; he thinks the old stories are adventures, not losses. *Wants:* to find the
  Lost Steps past the Overlook and draw a map of everywhere. *Voice:* questions and "!": "What is this? Why?" *The
  fog:* not afraid; wants to fight the Collector himself. *Places:* everywhere, especially the Crystal grotto and the
  Lost Steps.
- **Mae** (walks about the square). *Who:* Kip's mother, Lou's daughter, the village's worrier. *Past:* was on the
  marsh road the night the fog came and walked home through it, holding a lantern and saying Kip's name so she
  wouldn't forget it. *Wants:* nobody else lost. *Voice:* orders out of love: eat, wear a scarf, come home. *The fog:*
  afraid of it, and of the wisps; she says so. *Places:* Mistmere (where the fog came from).
- **Lou** (on the bench, eating). *Who:* old, slow, kind, sighs "Ah." *Past:* a fisher and road-walker who sailed his
  boat, the Little Gull, to the Old Harbour each spring; after the fog he stopped walking and left the boat there.
  *Wants:* to see the sea again (the Lou and Kip arc). *Voice:* "Ah.", slow sentences about the past, birds and the
  sea. *The fog:* sad more than afraid. *Places:* Lantern bay shore (the Little Gull).
- **Fen** (musician, lute). *Who:* dreamy, forgets what he was saying mid-song. *Past:* left with the Wayfarers the
  night of the fog to find music elsewhere; learned the lute at the Drowned orchard; came home alone a year later,
  with one broken string, and won't say why. *Wants:* to write a song the fog can't take. *Voice:* half-sung, trails
  off ("La la... wait"), talks about songs and stars. *The fog:* thinks the Collector "never heard a song twice".
  *Places:* the Quiet Market (Hollin, Lark), the Echo mines.
- **Lune** (dancer). *Who:* Sol's twin, fast, loud, must win. *Past:* the twins were babies the night of the fog;
  Lune decided early that if the village couldn't sing, it could at least jump. *Wants:* to win, at everything.
  *Voice:* commands and races: "Jump! Faster! I win!" *The fog:* laughs at the scary bits, to be brave. *Places:*
  Mistmere (laughs at the Nasnas; Sol scolds).
- **Sol** (dancer). *Who:* Lune's twin, slow, calm, gentle. *Past:* the same as Lune's; Sol decided the village needed
  calm more than speed. *Wants:* everyone to slow down and dance together. *Voice:* soft, few words, "Slowly.
  Together." Often answers Lune. *The fog:* feels sorry for the things lost in it. *Places:* the Echo mines ("your
  voice comes back").
- **Oro** (the elder, by the fire). *Who:* the storyteller: tall tales by day, true stories by night. *Past:* the
  oldest Muffle; he knew the Collector when he was the quiet guest and liked him. *Wants:* the stories told before he
  forgets them. *Voice:* "Long ago...", big fish by day, quiet truths at night. *The fog:* pities the Collector (W1 A):
  "Not a bad man. A sad one." *Places:* the Archive, the Lost Steps, the Crystal grotto.

**Lantern Cove**
- **Ebb** (lighthouse keeper). *Who:* gruff, keeps rules, secretly soft. *Past:* kept the tower until the night it
  went dark, then stood on the rock every night anyway. *Wants:* the light kept, and the tower's first flame back from
  the Ifrit (the Ebb arc). *Voice:* rules and duties: "Clean glass. Bright light." Short; one "Hm." *The fog:* pities
  the Ifrit ("It is cold without it. Poor thing."). *Places:* Ember springs, Lantern bay.
- **Dory** (boatbuilder). *Who:* cheerful, practical, counts boards. *Past:* apprenticed to the harbour builders at
  the Old Harbour before the fog; came to the cove to build boats nobody can sail far yet. *Wants:* to sail a boat she
  built to the Old Harbour. *Voice:* work sounds and counting: "Tap, tap! One more board." *The fog:* not afraid of it,
  only of a leaky boat. *Places:* Lantern bay shore (the Old Harbour).
- **Clem** (gardener). *Who:* gentle, slow, forgets names. *Past:* kept the old garden above Willow falls, where every
  plant had a name; the fog took the names and Clem moved to the cove with the seeds. *Wants:* every flower's name
  back (the name garden arc). *Voice:* talks to the flowers, starts names and can't finish them ("Its name is...").
  *The fog:* sad, patient: "Slowly, slowly." *Places:* Willow falls.
- **The livelier cove** (the owner's Decision 5, 2026-12-12; prototype `cove_life`): **Gus** (shorefisher), an easy-going
  old fisher on the inlet sand by Dory's boathouse, who loses more fish to the gulls than to the sea; **Hettie** (basket), who walks
  the lanes to the well, the mill and the beach and keeps an eye on the children; **Moss** and **Pebble** (child1, child2), two
  small Muffles born after the fog, who play hide and seek by the well and want to ring Tolly's bell one day. Lines cove-52 to 75.
- **Tolly** (bell-ringer). *Who:* the cove's town crier, excited by everything. *Past:* inherited a small hand bell
  from the moor's watchmen, who rang the big bell on Stormwatch tarn to name the storms. *Wants:* a BIG bell (the big
  bell arc). *Voice:* "Ding!", news, CAPITALS. *The fog:* rings the bell at it. *Places:* Stormwatch tarn.

**The shared lines.** Every "any Muffle" line goes to the one Muffle whose voice fits, reworded into that voice
(market-2 "The apple is red and the banana is yellow" becomes Marlo's; market-4's shirt, Suri's; tavern-1's tea,
Tuck's; the pier's, Nell's; cove-4 "The light went out the night of the fog", Ebb's). A line no voice fits is
dropped. Each Muffle then has about ten lines: the times of day, a festival line, one about its past, one about
what it wants, one about the fog, and the Adventure lines of 7.2. Built behind a prototype flag (`muffle_voices`):
with it off the village speaks as today.

---

## 8. The world answers the player's learning (pictures, never strength)

The Glyph chapters already change the village. They should change Adventure too, so known words make the whole
world brighter:
- **500 words, Songs Return:** songbirds in the tier-1 areas; at the Quiet Market, Fen's lute joins Lark's song.
- **1,000, The North Road** (moved from 2,000 by the owner, 2026-12-13, so the village's steps come before the Lost
  Steps, which open at the same count): the Overlook's telescope gains views: after finding the Lost Steps, it shows
  them winding into the snow; after first beating the Collector, a faint purple glow on the far horizon: the Archive.
  (Today the telescope shows only the sea, a boat and roofs, though the lore outline promised "where the fog came
  from".)
- **1,500, The Story Circle:** Oro's Adventure stories (7.2) can be told.
- **2,000, The Lantern Tower** (moved from 1,000 the same day): the tower's beam sweeps Lantern bay shore's sky; tide
  jellies glow brighter.
- **3,000, The Glyph Awakens:** the Collector's line changes (section 6); every Waystone the player wakes shines a
  moment longer.

---

## 9. Art each area needs (for the asset chat later; nothing drawn here)

To go to the asset chat ("Art style guide from the original ground tiles", local_b3ee32c5) area by area, as each is
built, in a brief like `game/adventure-art-brief.md` (which already covers Willow falls). Each area follows the plan's
rule: 4-6 ground tiles, 8-12 props, 1 landmark, 2-3 air effects, 3 locals (6 anims each), a guardian, and **its own
Waystone**.

| Area | Ground | Props (the story ones in **bold**) | Landmark | Air | Its Waystone |
|---|---|---|---|---|---|
| Lantern bay shore | wet sand, tide flats, rock pool, shingle, dune grass | **broken lantern glass**, **sand mounds**, **gull nests on posts**, mooring posts, nets, buoys, **beacon cairns (dark, lit)**, rock pools, wreck rocks | **the *Little Gull* wreck**; the far tower across the water (dark and lit) | sea spray, drizzle, the beam sweep | sea-worn, barnacled |
| Willow falls | (in the existing brief) | (in the existing brief) + **the name-stone**, **cracked voice jars** | the great falls with the cave | (existing) | mossy, ferns at its foot |
| Ember springs | ash, cooled crust, coal bed, teal spring, lava | **steam vents (breathing)**, **coal beds**, **charred shrubs**, **kiln terraces**, **stacks of unfinished jars**, the bathhouse front | **the jar kiln** | steam banks, embers, heat shimmer | black basalt, a rune of fire |
| Stormwatch tarn | heather, moor grass, wet rock, tarn water | **iron rods**, **flattened heather rings**, **watchtower ruins with bells**, **rook nests**, boulders, pines | **the great bell tower** | rain, mist, lightning | slate, a rod on top |
| Crystal grotto | cave floor, crystal ground, dark pool, rubble | **geodes**, **glow-worm threads**, **crystal clusters (some lurkers)**, stalactites, miners' lamps, **ink marks going down** | **the geode chamber** | drips, glints, bat lights | crystal-studded |
| Mistmere | black water, boardwalk, bog moss, peat | **boardwalks round bubbles**, **moon lilies**, blue caps, dead trees, **the half jar** | **the standing-stone ring** | fog banks, wisps, will-o-lights | a tall standing stone |
| Sunken dungeon | wet flagstones, flooded floor, drains | **chains**, **drowned candles**, **drain grates**, **gargoyle spouts**, **the name wall** | **the Name Vault** | dripping, braziers | a carved grave-marker style stone |
| Old fort | cobbles, yard dirt, keep floor | **violet banners**, **magpie hoards**, **arrow slits**, **straw targets**, **dropped shields**, **jar carts** | **the Collector's study** | banners, torch smoke | a fort milestone, sealed with wax |
| Echo mines | rail track, rock floor, timber floor | **timber props with bats**, **chalk arrows**, **cracked roof**, **ore heaps**, mine carts | **the mine book (the Blank Page's place)** | dust falls, lantern glow | a miner's marker post |
| The Archive | shelf-hall floor, ink-stained boards | **shelves of jars**, **half-eaten labels**, **gaps where shelf golems stood**, ink pots, his desk with **three jars** | **the Collector's desk** | jar glows, drifting letters | none: the Archive's door |
| Quiet Market | trodden clearing | wagons, lanterns, trade stalls, Lark's stool | the wagon ring | lantern glow in fog | none |
| Lost Steps | snow, stone steps | wisps on steps, pilgrim cairns | **the washing shrine** | snow, wisps | an old pilgrim stone |

**Shared, across areas:**
- **The guardians**: the Tide leviathan's walking form and the Geode warden are new; the others reuse raid art.
- **Characters**: Hollin, Lark and Wick (Muffles, in the Muffle style); the Word Collector himself (plan 8).
- **Item icons**: 85 at 16 × 16, plus 32 × 32 card pictures; relic icons.
- **Story pages** (if W6): one small page picture per page, and the Item book tab.
- **Village**: Kip's map board, the jar lanterns, the area souvenirs (7.4), the bigger cove bell, Lark in the tavern.
- **Fishing**: the lost-thing catches (message bottle, seed packet, potter's stamp, watchman's whistle, miner's lamp,
  lamplighter's taper); the dark lighthouse for Lantern bay; the singing frogs; the steady vents; the struck rod;
  the glow-bat lantern; Mistmere's six settling wisps.

---

## 10. The owner's choices

Each has options and a pick; one decision picture each, in the main chat's notes folder (`adventure-mode/world-*.png`).

- **W1. Who the Word Collector is.** **The owner (2026-12-11): A.**
  A: a grieving scholar, the last speaker of a lost language, who jars words so none can ever die again: proud,
  sad and wrong. B: a proud tyrant who wants only his own words heard (the old outline's wording). C: never
  explained. **Pick A**: it gives him a motive that is about language itself, and keeps "proud wizard who wanted the
  words for himself" true.
- **W2. What the Muffles' language is.** **The owner (2026-12-11): A.**
  A: the Wellspring tongue, the root of every language, so it wakes as whichever language you learn. B: their own
  language, which your learning somehow wakes. C: never explained. **Pick A**: it explains why the game works in
  all 18 languages.
- **W3. The jinn guardians: prisoners or servants?** **The owner (2026-12-11): C.**
  A: all bound against their will. B: all willing servants, paid in stolen things. C: each with its own reason (the
  Marid a prisoner, the Ifrit paid in the lighthouse flame, the Si'lat a rival thief, the Nasnas waiting for its
  other half). **Pick C**: four different motives, and it settles the raid text's "sealed in a bottle" against the
  plan's "jar-keepers".
- **W4. How far to change the fishing spots.** **The owner (2026-12-11): A.**
  A: keep names and fish; add the lore pieces (dark lighthouse until the Lantern Tower chapter (1,000 words then, 2,000 since 2026-12-13), lost-thing catches, changes after
  Adventure wins). B: rebuild each spot as the edge of its Adventure area, renaming ponds and fish to fit. C: leave
  fishing as it is. **Pick A**: the spots get story and change with the player, and nothing fishing players know
  is taken away.
- **W5. How much village life to build first.** **The owner (2026-12-11): A**, and every Muffle its own character (7.5).
  A: the Adventure Muffle lines, Oro's three new stories, the first three arcs (Lou and Kip, Tuck's children, Ebb's
  flame) and the town events. B: lines only. C: everything in section 7 at once. **Pick A**: the most life for the
  least art.
- **W6. Story pages.** **The owner (2026-12-11): B.**
  A: no written lore beyond Muffle lines, Oro's stories and the one-line item notes (as decision 17 C). B: also
  **story pages** found in secret places (Lou's log, the storm book, the miners' song...), kept in a "Pages" tab of
  the Item book. Foes still have no text. C: a full journal that also describes each foe. **Pick B**: secrets get a
  reward worth finding, and decision 17 C still holds for foes.
- **W7. The Collector's arc in the long run.** **The owner (2026-12-11): A.**
  A: he stays the final boss, escaping each time; the fog slowly shows it has slipped his control. B: the fog
  becomes the true last enemy in deep loops, and the Collector ends up helping against it. C: he can be
  talked round in the end, and the jars returned. **Pick A for now, B later**: the first build keeps decision 8
  exactly; this file already lays the clues for B so the story can grow.
- (Smaller: the lantern girl's name, the owner 2026-12-11 "sure, give her a name": **Lumi**, 2.2. Still for later:
  the Lost Steps' sealed door, answered 2026-12-13: **A, at 1,000 words** (12.9).)

---

## 11. Build order (when the owner says go; all prototypes behind `feature()`)
1. The `adv <flag>` conditions in the Muffle line code, Adventure setting the flags, the lines of 7.2 through the
   usual Muffle line sync (18 languages), the line fixes in 7.2, and the HANDOFF canon line.
2. The fishing fixes of W4 A: Lantern bay's lighthouse dark until the Lantern Tower chapter (2,000 words); then the lost-thing catches.
3. Items in waves with each area: each new area brings its 3 locals and about 12 new items (with their Item book
   notes, translated).
4. Story pages (W6), with the secrets they sit in.
5. The arcs (7.3), then the town events (7.4).
6. Each area's art through the asset chat, area by area (section 9).

---

## 12. Adventure's story, told in full (the lore team, 2026-12-11)

The owner, 2026-12-11: "I want to get all the enemies made, the assets, the items, the lore. I want all of it made".
This section is the story a run tells, from the camp to the Archive, and **every line the game shows for it**. Where
each line lives in the code:
- **Lines in the app's language** (the run's words: the camp, area names, Waystones, doors, the end of a run, the
  Word Collector): `web/js/game/advlore.js`, in English, shown through `t()` and translated with `tools/i18n`.
- **What a Muffle says** (the camp's Bix and Kip, the Quiet Market's Hollin, Lark and Wick): in the language being
  learned, with unknown words in Muffle glyphs, as in the village (the owner's rule for every Muffle). They live in
  `web/js/game/muffle-script.js` (places `camp` and `caravan`) and `game/muffle-lines.txt`, all 18 languages.
- **The door words** (a road's name, read in the language being learned): `web/js/game/advwords.js`, 18 languages.
- **Foes say nothing** (decision 17 C). A guardian's story below is for the people who make the area: it must be
  drawn into the place (6.6 "Built around it"), never written on screen. The only guardian text in the game is its
  name when it comes ("The Si'lat has come!").

### 12.1 The Word Collector: his whole story

He is the last speaker of a dead language, and he cannot bear one more word dying. Everything he does comes from that,
and everything he does is wrong in the same way: he keeps words by stopping them being said.

1. **The grey city (long ago).** He was born in the Old Hand's city of scribes, where words were written more than
   spoken. His mother sang to him in the Old Hand. One by one the speakers died or moved away and spoke other
   languages; by the time he was grown, he spoke it only with her. When she died, he had nobody to say it to.
2. **The forgetting of his own tongue.** He wrote down every word he still had. It didn't help: a written word with
   nobody to say it to fades from the one who wrote it. Within ten years he couldn't read his own lists. He kept one
   word he could still feel the shape of, in a small glass jar (its glow almost out now, on his desk in the Archive).
3. **The long walk.** He swore that no word would ever be lost again. He learned glass from the Saltglass dune-makers
   and ink from the scribes, and walked from village to village writing languages down, always arriving too late.
   He crossed Frostbell pass in winter (his footprints are still frozen there, 4.13), and came over the hills to the
   Muffles.
4. **The quiet guest (one season).** The Muffles took him in. He sat by Oro's fire every night and wrote. He loved
   Oro's story of the lantern girl most, and asked for it again and again. Children followed him because he gave them
   paper. He liked them, and they liked him. Oro called him "the quiet guest" because he listened more than anyone.
5. **The turn (the autumn festival).** At the festival the children sang the old harvest song with new words they
   had made up, and everyone laughed and joined in. To him it was a murder done in daylight: an old word dropped,
   a new one in its place, and nobody even sad. That night he bottled his first word: **his own name**, so that
   nobody could ever change it. Then **Lumi's name**, so her story could never be told wrong. He told himself he
   was keeping them safe.
6. **The night of the fog.** He knew a word being said can't be taken, so he waited for night, when nobody speaks.
   The purple fog was meant to be a gentle sleep. He walked the village with his makings and jarred the sleeping
   words, and left before dawn.
7. **What went wrong.** The fog kept the crumbs he couldn't jar, and grew a hunger of its own: the Forgetting. It
   swallowed three of the Muffles' built places (the Mumbler, Static, the Blank Page), and now it eats his labels too.
   He made the Forgetting and can no longer steer it.
8. **Now.** He lives in the Archive beyond Mistmere. He fires new jars in the Ember springs kilns, gathers them at the
   Old fort, and has begun digging toward the Wellspring under the Crystal grotto, because if he could jar the spring
   itself, **no language anywhere would ever change again**. That is his last plan, and the reason the run matters.
9. **What he doesn't know.** The player's words can't be taken: they are being said. Every run proves the thing he
   decided was impossible, and he can't stop coming back to look.

**What he wants from the player.** Nothing, at first: they are one more careless speaker. As the player knows more
words he becomes curious, then shaken (his lines in 12.2 follow that). He never begs, never threatens a creature,
never says anything cruel about the Muffles. He is polite, tired and sure he is right.

**How he looks** (for the art brief, plan 8): tall and thin beside the round Muffles, a long ink-stained coat with
glass jars on cords at the belt, round spectacles, a quill behind one ear, a satchel of labels. Not a monster: a
scholar. Violet light leaks from the jars he carries.

### 12.2 The Word Collector's lines (advlore.js `collectorLine`)
Simple English, short, said in a speech box over him; translated into the app's language.

| When | Line |
|---|---|
| He appears, the first time ever | "A traveller, in my house? Mind the shelves. Everything here is kept." |
| He appears, the player knows fewer than 500 words | "Careless. You will lose them. Everyone does." |
| ... 500 to 1,499 | "You keep them in your head? Heads forget. Jars don't." |
| ... 1,500 to 2,999 | "So many. And still you say them every day. Why?" |
| ... 3,000 or more | "They are not asleep in you at all. ...How?" |
| He appears, after 3 wins | "You again. You still say them out loud, I see." |
| He appears, after 10 wins | "Ten times. I have stopped counting jars and started counting you." |
| Two thirds of his health gone | "Every jar you break, I fill again. I have ink. I have time." |
| One third left | "Stop! That one was a lullaby. Do you know how rare...?" |
| One third left, after 3 wins (the W7 B clue) | "That label... the fog has eaten it. What was in that jar?" |
| A jar breaks (one of four, at random) | "No!" / "Careful. It is very old." / "That was mine to keep." / "Put it down." |
| He escapes (the canon line) | "Words always find their way home... but I collect faster." |
| He escapes, after 3 wins | "Fly home, then, little word. I will find another." |
| He escapes, after 10 wins | "Ten words, said again. I don't understand you. I will." |
| The run ends in the Archive (the player's team faints) | "Rest. I will keep your words safe for you." |
| "Go deeper" (a loop) | "Deeper? The fog is hungrier down there. Even I don't go." |

### 12.3 The guardians' stories (for the area makers; no text in the game)
Each is told in its place: what is built round it, what changes when it is beaten (6.6). Section 4 has the short form;
here is each one whole.
- **The Tide leviathan (Lantern bay shore).** A great fish older than the harbour, which swam ahead of the boats on
  dark nights. Lumi's lantern and the leviathan worked together: the light showed the rocks, the fish showed the way.
  When the fog took the harbour's names, it forgot which water was home. Now at low tide it drags itself onto the
  flats and searches the wrecks for a boat to guide. *Drawn:* its furrows across the flats lead to the *Little Gull*;
  barnacled posts it has rubbed smooth. *Beaten:* it slides back into the bay and its fin turns, once, toward the dark
  tower.
- **The Si'lat (Willow falls).** A thicket spirit who collects voices as he collects words. She came to the falls after
  the fog because a garden whose frogs had stopped singing was full of unclaimed voices. She serves him only to get
  near his carriers, and robs them: behind the falls, her cave holds cracked jars with voices in them instead of
  words. She calls travellers in a friend's voice (Wren heard her brother). *Drawn:* the cave of cracked jars; thorn
  arches shaped like ears. *Beaten:* one cracked jar in the cave lets its voice go: a frog's four-note song drifts out
  over the pool.
- **The Ifrit (Ember springs).** The fire under the springs, which kept the potters' kilns hot for their praise. The
  Collector paid it with the lighthouse's first flame, taken the night of the fog, and set it to fire his jars. It
  isn't wicked: it is afraid of the cold the fog brings, and the flame is the warmest thing it has ever held.
  *Drawn:* the jar kiln, a small gold flame caged in its heart. *Beaten:* a spark of that flame escapes and floats off
  toward the sea (Ebb's arc).
- **The Marid (Stormwatch tarn).** The moor's own storm, which the watchmen named and so tamed politely. The Collector
  caught it in a great bottle to guard the tarn. The bottle is cracking. *Drawn:* the bottle sunk in the tarn,
  lightning leaking from its crack; the iron rods all bent toward it. *Beaten:* the crack widens; a clean storm washes
  the moor for the rest of the visit.
- **The Geode warden (Crystal grotto).** The oldest geode beetle, grown as big as a house over a thousand years of
  eating fallen crystal (fallen words). It kept the deep pool where the Geode whale sleeps. Muddled by the fog, it
  guards the pool against everyone, the Collector's diggers included. *Drawn:* its trail of chewed crystal stumps;
  the ink shaft it has half blocked with its own shed shell. *Beaten:* it curls up and sleeps across the ink shaft,
  so the makings can't dig past it that visit.
- **The Nasnas (Mistmere).** Half a traveller: a Wayfarer crossing the marsh the night of the fog, caught at its edge,
  half taken into it. The Collector holds the other half in a jar and has promised it back "when the last word is
  jarred". So it guards his road, hopping on one leg, and every word the player learns puts that day further off.
  *Drawn:* the half jar on a stone; one set of footprints that stops in the middle of the boardwalk. *Beaten:* it sits
  down by the half jar and doesn't move until you leave.
- **The Mumbler (Sunken dungeon).** Not the Collector's. The Name Vault murmured the names of everyone who had gone,
  all day, so they were still said. The fog swallowed the murmur and it became a thing: every name at once and none
  of them. *Drawn:* the name wall gone blank around it; candles that gutter when it passes. *Beaten:* the murmur stops,
  and for a moment one name on the wall can be read (Odo's arc).
- **Static (the Old fort).** The fort's signal horns called across the moor; the fog filled them and they blare noise
  where the words should be. *Drawn:* horns on every tower, cracked; magpies that flinch when it sounds. *Beaten:* the
  horns go quiet, and the Collector's banners hang still.
- **The Blank Page (the Echo mines).** The mine book that redrew itself as the miners dug. Filled with fog, it unwrites
  the tunnels as you walk. *Drawn:* chalk arrows that fade as you pass; walls that weren't there. *Beaten:* the
  miners' chalk arrows come back, all pointing home.

### 12.4 Each area's story, and the line that greets you
When you walk into an area, its name shows with one line (advlore.js `areaLine`): the place's story, never a foe's.

| Area | Its story in three beats | The line |
|---|---|---|
| Lantern bay shore | Boats once came in to the Old Harbour with new words. The fog took the word for light; the tower went dark and the harbour sank. The leviathan still looks for boats to guide. | "The coast the light can't reach." |
| Willow falls | The Muffles' name garden, where frogs sang every plant its name at dusk. The names went; the garden grew wild. The Si'lat moved in for the voices. | "The garden nobody tends." |
| Ember springs | The bathhouse and the potters' kilns, kept in rhythm by a counting song. The song went; the vents lost time. The Collector fires his jars here now. | "The fires that lost their rhythm." |
| Stormwatch tarn | Watchmen named each storm from their towers, and named storms passed politely. The names went; the storm was bottled. The bottle is cracking. | "The watch with no one to call it." |
| Crystal grotto | Crystals are words that seeped down from the Wellspring and went hard. The miners sang the bats to follow them. Now ink marks go down, toward the spring. | "The dark under the hill." |
| Mistmere | The meeting ring of the Wayfarers, each stone a road to another land. The fog came this way first. The wisps lost their stones. | "Where the wisps lost their places." |
| Sunken dungeon | The Name Vault, where the names of the gone were carved and said. The names went blank; the murmur became the Mumbler. | "The names under the road." |
| Old fort | The hill fort that watched the road. The one place the Collector holds outright: his jars are gathered here. | "The Collector's stronghold." |
| Echo mines | Tunnels that echoed the miners' words back to guide them home. Now they echo only footsteps, and the map unwrites itself. | "The mines that echo the wrong thing." |
| The Archive | His house: every sleeping word in a jar, every label in his hand, and the fog nibbling at the labels. | "Mind the shelves. Everything here is kept." |
| The Quiet Market | The Wayfarers' caravan, hidden in the fog since the night it came. | "Lanterns in the fog. Someone is singing." |
| The Lost Steps | The pilgrims' road past the Overlook, up to the shrine that washes muddled words. | "The road beyond the Overlook." |

### 12.5 Why the doors exist (plan 4.1, in full)
- **Roads are kept by their names** (the law of names, 2.2). Each Muffle road had a Waystone at its start that said its
  name all day; travellers followed the names. The fog put the stones to sleep, the names went quiet, and the roads
  faded into the fog.
- **Your words wake a Waystone**, and a woken stone tries to say its roads again. It has only just woken, so it can
  remember **two** of them: two arches of light rise, and each says its road's name **as a word in the language you
  are learning** (12.6). That is why choosing a road is a small piece of reading.
- **The fogged door.** Sometimes the stone remembers that there was a road but not its name: the arch is filled with
  fog. Roads the fog has held longest are wilder (a richer place, a harder guardian).
- **The sealed third door.** The Wayfarers hide two places from the Collector: their caravan (the Quiet Market) and the
  pilgrims' road to the washing shrine (the Lost Steps). Their roads are sealed in fog on purpose, and open only to
  someone who says real words (three real cards): the makings can carry letters, but they can't say a word.
- **The hum.** A Wayfarer road-singer sometimes stands at the Waystone and hums each road's old tune. The Forgetting
  took the words of their road-songs; each road you walk gives them back a line (Songs Return lore).
- **Loops.** On "Go deeper" the stones remember older, harder names, from your own cards.

### 12.6 The door words (advwords.js; the road names, in every language)
A road's name is one everyday word, chosen so a beginner can read it (the owner's rule: lines short and elementary).
| Road | Word | Why |
|---|---|---|
| Lantern bay shore | sea | the harbour's road |
| Willow falls | flower | the name garden |
| Ember springs | fire | the kilns and the Ifrit |
| Stormwatch tarn | rain | the storms of the moor |
| Crystal grotto | stone | words gone hard |
| Mistmere | moon | the moon-lit marsh |
| Sunken dungeon | name | the Name Vault |
| Old fort | wall | the hill fort |
| Echo mines | voice | the echoing tunnels |
| The Archive | word | his house of words |
| The Quiet Market | song | Lark's song |
| The Lost Steps | snow | the cold road up |

### 12.7 The camp, the run and its end (advlore.js)
**The camp** sits where the North Road meets the fog, past the Overlook's foot. A fire, a cart, a Waystone that is
always awake (the first one the Muffles relit). **Bix keeps it.** He was the night watchman who slept the night the
fog came (7.5); now he keeps the camp fire every night and watches the fog's edge, wide awake, and this is how he
makes it right. **Kip** turns up whenever he can get away from Mae. Their lines (in the language being learned) are
in muffle-script.js, place `camp`:
- Bix: "I keep the fire. I don't sleep. Not here." / "The fog is quiet tonight. I'm watching it." / "Go. I will keep
  the fire lit for you." / "Back? Good. Sit by the fire." / (after the first win over the Collector) "You beat him?
  I stayed awake all night. We both did well."
- Kip: "Can I come? Please? Next time?" / "Bring me a crystal! Or a feather!" / "Mum thinks I'm in bed. Shh!"

**The village gate** (the owner, 2026-12-12): a wall marks the village's edge and Adventure is walked out through its
gate. Bix keeps the gate as well as the camp fire beyond it, so the same watchman sees you out and home (muffle-script.js,
place `gate`, picked by id): "Going out? The fog is out there. I'll watch the road." (gate-1, walking up) / "Go on.
I'll keep the lantern lit until you're back." (gate-2, going out) / "You're back! Good. Now I can yawn." (gate-3, home
after any run). The sign by the gate (advwords.js `gateSign`, in the language being learned; it names no place, so it fits wherever the gate stands): "Past
here: the fog. Come home safe."

**The run's own lines** (the app's language):
- Starting a run (one of): "The fog is thin tonight. The road is open." / "Your team is ready. The fog is waiting."
  / "Bix lights a lantern for you. Go, and come back."
- A Waystone wakes (one of): "The Waystone says its name again." / "The stone remembers. Two roads wake." / "Real
  words, said aloud: the fog lets go of the stone."
- The doors: "Two roads remember their names. Choose one." / a fogged arch: "This road's name is still under fog." /
  the sealed arch: "A sealed road. {0} real cards will open it." (advdoors-ui.js's own line)
- The run ends, all three fainted: "The fog closes behind you. Your creatures are safe at home." and below it (one of):
  "The words you said tonight are still yours." / "The fog keeps the road. It can't keep what you learned."
- An area cleared, the run going on: "The fog draws back. The road goes on."
- The Collector beaten (victory): "A jar breaks. A word flies home to the village." and below it: "He is gone again,
  but one word is free." Then in the village, Jar night (7.4).
- Quitting at a Waystone (the run is saved): "The Waystone will remember where you stopped."

### 12.8 The Quiet Market (place `caravan`; the language being learned)
Hidden behind a sealed door. Wagons in a ring, lanterns, Lark singing in the middle; the fog clock stops. Who is there
and what they say:
- **Hollin** (leads the caravan; an old road-singer; Suri's best friend, still in the crooked hood Suri sewed):
  "Welcome, friend of the road. Sit. The fog can't find us here." / "We pick up what the fog drops." / "We left the
  night of the fog. We can't go back with empty hands." / "My hood is crooked. Suri sewed it. I love it." / (once the
  player has met Lark) "Tell Tuck... no. Not yet."
- **Lark** (Tuck's daughter; the only one who sings in the fog): "Shh. Listen. The only song left out here." /
  "Mae still says that? Ha! Some things never change." / "Does my father still talk all day?" / "We are well. We
  are ashamed. Don't tell him that part."
- **Wick** (Tuck's son; the trader): "Letters for things! Good things! Mostly good." / "Everything here was lost
  once. Now it's found." / "My sister sings. I sell. Fair, no?"
Talking to Lark sets the flag `lark` (Tuck's arc, 7.3). Art: Hollin, Lark and Wick as Muffles (section 9); brief sent
to the asset chat.

### 12.9 The Lost Steps
**What they are.** Not the North Road steps (the village opens those at 1,000 words). These are the old **pilgrim
steps** that go on past the Overlook, up into the snow, toward the hills the fog came over. At the top is the
**washing shrine**: a stone basin fed by a thread of Wellspring water that has run all the way up inside the hill.
Long ago Muffles climbed here with words gone muddled (a name said wrong for years, a song half forgotten) and said
them over the water until they came clear. Oro climbed them when he was young (his line in the village).

**In the Forgetting.** The fog's last wisps sat down on every step and stayed. The shrine still works, because its
water still comes from the spring: here, and only here, a Fog-touched item can be washed clean (plan 4: you lose its
price and its gift becomes a plain one; numbers are the items team's).

**Why they matter for the long story.** From the top you can see where the fog came from: a faint path over the
far hills toward Frostbell pass, the way the Collector came. The Overlook's telescope shows these steps once found
(section 8). Later, the steps are the road to the Wellspring's source (the thread for W7 B).

**Their lines** (the app's language): arriving, "The road beyond the Overlook. Wisps sit on every step." At the
shrine: "The shrine's water still runs clear. Wash one fog-touched thing." After washing: "The fog lets go of it."
The clock stops here, as at the Quiet Market. **The Lost Steps' sealed door only turns up in a run once the player
knows 1,000 words** (the owner, 2026-12-13: A, "but at 1,000 words instead of 2,000"). The same day he moved the
village's North Road chapter to 1,000 too (and the Lantern Tower to 2,000), so the story reads in order: the village
opens its own steps up to the Overlook, the telescope there shows the old road going on into the snow, and from the
next run its sealed door can turn up. Oro hints at them from 1,000 words until they're found (square-96).

### 12.10 Lines the items team should check with us
The items team writes its own Item book notes (5.2-5.7) and checks them with the lore team. Rules for a note: one line;
ties the item to a Muffle, a place or the Forgetting; never explains a foe (17 C); never names Lumi (her name is in a
jar until Lantern night); keeps every Muffle's character (Hazel's soup, Mae's scarf, Tolly's bell).
