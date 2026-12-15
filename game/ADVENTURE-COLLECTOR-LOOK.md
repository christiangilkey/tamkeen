# The Word Collector: his look in stages, and the skins won from him (plan, 2026-12-13)

The owner chose it on 2026-12-13 ("A: the Word Collector's looks. The final boss gets a proper look that changes as you
get further in"). Behind the prototype flag **`adv_collector_look`** (`released: false`) until he says to release it.
Only the asset chat draws the art (brief in section 4). His story: WORLD-BIBLE.md 2.3 (the quiet guest) and 4.10 (the
Archive). Art brief so far: game/adventure-foes-art-brief.md section 10.

## 1. Today
- He has **no picture at all**, nor has the Geode warden. A guardian with no picture is drawn as only its shadow and
  health bar (adventure-draw.js `guardian`), so the final boss is close to invisible. That is a bug, fixed first,
  without a flag (step 1).
- His fight already has three acts (advfoes.js GUARDIANS.archive `phases`, at full, 2/3 and 1/3 health), each opened
  by setting out his jars, and at the end he flees. The acts change his moves, not his look.
- His base look is not chosen yet (the owner, 2026-12-14). Look A (`word-collector-a.png`, 578b1c1bb) is **not** him.
  The one to follow is the facing-camera redraw (`decision-pictures/word-collector-redraw.png`, the asset chat's
  wc_calm and wc_act1 plans), which the asset chat is redrawing with two fixes: the head joined properly to the body,
  and a cleaner robe. It shows the owner before any strips are made. The stages below work with whatever look he picks.

## 2. The stages ("changes as you get further in")
Within one run, he goes from a rumour to the man himself; then, as his fight begins, he transforms into something
evil and magical, and grows more extreme at each act (the owner, 2026-12-13: "when you fight him he must transform and
look evil and magical, not a normal guy").

| Stage | Where | What players see |
|---|---|---|
| **1. A figure in the fog** | tier 1 areas | When an area's guardian falls, a tall dark shape stands far off at the fog's edge for about 4 seconds, then is gone. Only a silhouette. No words, no fight (decision 17: stories told by the place, not by text) |
| **2. Jars catch the light** | tier 2 areas | The same moment, a little nearer: the jars at his belt glint in their colours; he turns away carrying the guardian's jar |
| **3. The guest, seen clearly** | tier 3 and the deep places | Nearer still, in full colour: his face half hidden, the coat patched where the fog is eating his work (WORLD-BIBLE 4.10) |
| **4. Before the fight** | the Archive, as he wakes | The calm Collector (his chosen base look), for a moment: the same man as the glimpses |
| **5. The transform** | his first move | `change1`: the coat billows, ink floods his sleeves, his eyes go violet, the jars round him blaze; the scribe is gone |
| **6. Act 1: the Curator** | full health | Already evil and magical: hovering, ink-dark, glowing eyes, jars orbiting, letters pouring off him |
| **7. Act 2: Unbound** | at 2/3 health | More extreme: the coat torn to flapping ink, jars cracking and leaking glowing letters, his writing hand a quill of light |
| **8. Act 3: the Collection** | at 1/3 health | Most extreme: the coat opens like shelves into the dark, a storm of jars turns round him, the pen scratches everywhere |
| **9. He flees** | his last blow | He sweeps what is left of the coat round and goes into violet fog; the last frame only fog and a few letters |

At the start of the fight and between acts, a short change plays once (the transform; the coat tearing; the coat
opening). A run that ends early never reaches the later stages, so a deeper run is the way to see him, which is
the point.

## 3. Hooks (who does what)
| Piece | Where | Who |
|---|---|---|
| A stand-in for any guardian without a picture (a tall shape in its element's colours with violet eyes, as foes have) | adventure-draw.js `guardian` | engine lead (areas team's go on the file); a bug fix, no flag |
| His act, readable by the drawing: the guardian's phase index kept on the foe (`f.stage`, set where the phase changes) | advfoemoves.js guardian CHOOSE (it already keeps `s.phase` privately) | **foes team** (one line) |
| The view carries `stage` (-1 before his first move, then 0, 1, 2); from his first move the picture is looked for as `boss/word_collector/act<n>/<anim>.png`, falling back to `boss/word_collector/<anim>.png` (his calm look), then the stand-in | advbattle.js `foeView`, adventure-draw.js `actFrame` | engine lead (done: 2b93cceb8, transform since) |
| The transform and each act change: `change<n>.png` plays once, all its frames at 120 ms, as act n begins (n = 1 is the transform at the fight's start); none when the screen first sees him already in an act | adventure-draw.js | engine lead |
| The glimpse: when a guardian falls outside the Archive, a spot at the fog's edge, 160-260 px from the player, on open ground in view, for 4 s; never touches anything, never blocks; which of three looks by the area's tier | advbattle.js (where `foe-down` of a guardian is handled) + adventure-draw.js | engine lead |
| All of it only with `feature("adv_collector_look")`, except the stand-in | prototype.js row | engine lead |

No numbers change: the fight, the sim and the run are as today. Tests: the stage path and its fallbacks, the glimpse
on open ground and harmless, nothing new with the flag off.

## 4. Art brief for the asset chat (after the owner picks his base look)
All on Resurrect 64, in Aseprite, game/ART-STYLE.md rules. Same strip layout as the other guardians (square frames
side by side). Path `web/game-art/boss/word_collector/`.

| File | Size | Frames | What |
|---|---|---|---|
| `idle.png`, `attack.png`, `hit.png` | 128 | 4, 6, 2 | **His calm look** (A): before the fight, and in place of any act not yet drawn. Only idle is really seen (for a moment) |
| `change1.png` | 128 | 8 or so | **The transform**: the scribe becomes the evil, magical Collector (any length; 120 ms a frame) |
| `act1/idle.png`, `act1/attack.png`, `act1/hit.png` | 128 | 4, 6, 2 | Act 1, the Curator: already evil and magical |
| `act<n>/faint.png` or `faint.png` | 128 | 6 | the flee from the act he is in (if only `faint.png` is drawn, it serves every act) |
| `act2/idle.png`, `act2/attack.png`, `act2/hit.png` | 128 | 4, 6, 2 | Act 2, Unbound: more extreme; torn coat of ink, cracked jars leaking letters |
| `act3/idle.png`, `act3/attack.png`, `act3/hit.png` | 128 | 4, 6, 2 | Act 3, the Collection: most extreme; coat open like shelves, a storm of jars |
| `change2.png`, `change3.png` | 128 | 6 each | the change into act 2 (the coat tears) and act 3 (the coat opens) |
| `glimpse1.png`, `glimpse2.png`, `glimpse3.png` | 64 | 4 each | far off: stand, look, turn, fade. 1 a dark silhouette only; 2 the jars glint; 3 clear, coat patched |

Order: the calm idle, the transform and the act 1 set first (so the fight looks right from its start), then the flee,
then acts 2 and 3 with their changes, then the glimpses (which use the calm look). About 17 strips: a large art job.

## 5. Steps
1. **Stand-in** for pictureless guardians (bug fix, no flag). Small.
2. **Flag row and the stage hooks** (`f.stage` from the foes team; view, bossFrame path, act change) with tests; it
   shows the stand-in, then each act's art as it arrives. Small-medium.
3. **The glimpses** (engine + draw) with tests and a picture at 390 px. Medium.
4. **Art arrives** from the asset chat in the order above; each strip checked in game at 390 px.
5. **Decision pictures and films for the owner**, then release on his say-so (CHANGELOG, whatis-special, flag).

---

# Part 2: the Collector's skins (the owner, 2026-12-13: "Both")

The prizes for beating him (plan section 8): looks for the player's own creatures, cosmetic only, never sold, never
a rank. Behind the prototype flag **`adv_collector_skins`** (`released: false`), separate from `adv_collector_look`.

## 6. How they work
- **They are colourings**, like the feat colourings (data.js VARIANTS, drawn by forms.js), so they already show
  everywhere a creature is drawn: habitat, battles, portraits, friends' screens. A friend on an older app version
  sees the usual colours (remote.js keeps only colourings it knows), which is safe.
- **Five:** `inkbound` Inkbound, `jarlight` Jarlight, `unwritten` Unwritten, `fogwalker` Fogwalker, `sealed` Collector's
  seal (plan section 8 has each look).
- **Won:** the first win over the Collector lets the player choose one of the five; each later win gives one not yet
  won, picked at random. Once all five are won, wins give nothing new for now (colour variants of the five come later,
  if the owner wants them).
- **Kept:** as tags, the way Nocturne's and Champion's are (`skin_<id>` in `state.tags`, joined across devices as
  the union by merge.js). How many may be held comes from the Item book's win count (advbook.js
  `state.adventure.wins`, already synced as the most of either device's): up to that many, five at most
  (rules.js `skinsOwed`, `takeSkin`, `giveSkins`). No advbook.js change.
- **Worn:** in the creature's colourings list, as today (variantOptions: a skin is open once held; a won skin not yet
  chosen shows as "Yours to choose", and picking it takes it). **The owner (S1, 2026-12-13): A**, any of the
  player's creatures may wear a won skin, "so it works exactly like those ones we already have" (Nocturne,
  Champion).
- **Until drawn:** a skin with no `drawn: true` in VARIANTS keeps the creature's usual colours and has no icon, so the
  code can land before the art.
- **No rank:** the gym looks score (gymlooks.js COLOURING_RANK) gives an unknown colouring the top mark, 3. The skins
  get an explicit entry so they don't silently count as "rarest" in anything compared between players.

## 7. Art for the skins (asset chat)
The owner wants each skin drawn in Aseprite and shown to him before it's built (plan section 8). So:
1. **Reference sheets**, one per skin: one existing creature (the same one for all five, e.g. a Juvenile) in that
   skin, 4-6 frames of its movement, on Resurrect 64. These go to the owner as a decision picture.
2. **Icons**: `icon/form_<id>.png`, 16 x 16, one per skin, like the other colourings' icons (data.js loads them).
3. Then the looks are written as forms.js code (pixels in, pixels out, tested), matching the sheets: the body look,
   the outline or pattern drawn once per pose, and the movement drawn each frame (drifting letters, a pulsing glow,
   lines writing themselves, mist trailing, the seal). The asset chat decides whether it writes that code itself or
   gives exact colours and timings for the engine lead to write.

## 8. Steps (skins)
1. Brief to the asset chat (sections 6-7); decision picture S1 to the owner.
2. Reference sheets drawn → the owner picks or changes them.
3. Code: VARIANTS rows with `collector: true` hidden unless `feature("adv_collector_skins")`; variantOptions; the
   the tags and win count (rules.js); the line at the run's end and the choice in the colourings list
   (adventure-ui.js, areas team's go); tests (won, joined across devices, worn, hidden with the flag off).
   Database: `supabase/v34-collector-skins.sql` adds the five to the colourings the server accepts on shared
   creatures (the owner runs it). Then forms.js looks, setting `drawn: true` per skin as each is done.
4. Films for the owner; release on his say-so.
