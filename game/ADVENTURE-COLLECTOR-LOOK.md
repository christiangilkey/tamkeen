# The Word Collector's look, in stages (plan, 2026-12-13)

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
- His base look is still waiting on the owner: `decision-pictures/adv-word-collector-look.png` (A scribe in a long
  coat, the asset chat's pick; B hooded archivist; C old hand with a yoke). The stages below work with any of the three.

## 2. The stages ("changes as you get further in")
Within one run, he goes from a rumour to the man himself, and in his own fight from calm to coming apart.

| Stage | Where | What players see |
|---|---|---|
| **1. A figure in the fog** | tier 1 areas | When an area's guardian falls, a tall dark shape stands far off at the fog's edge for about 4 seconds, then is gone. Only a silhouette. No words, no fight (decision 17: stories told by the place, not by text) |
| **2. Jars catch the light** | tier 2 areas | The same moment, a little nearer: the jars at his belt glint in their colours; he turns away carrying the guardian's jar |
| **3. The guest, seen clearly** | tier 3 and the deep places | Nearer still, in full colour: his face half hidden, the coat patched where the fog is eating his work (WORLD-BIBLE 4.10) |
| **4. Act 1: the Curator** | the Archive, full health | His whole look: tall, neat, careful; quill raised, jars glowing; loose letters drift off him like dust |
| **5. Act 2: Unbound** | at 2/3 health | His coat tears and flaps, ink runs from his sleeves, two jars crack and leak glowing letters; he writes faster, hunched |
| **6. Act 3: the Collection** | at 1/3 health | His coat opens like shelves; a ring of his jars turns round him; the pen scratches everywhere |
| **7. He flees** | his last blow | He sweeps the coat round and goes into violet fog, a quill dropping; the last frame only fog and a few letters (the existing flee strip) |

Between acts, a short change plays once (the coat tearing; the coat opening). A run that ends early never reaches the
later stages, so a deeper run is the way to see him, which is the point.

## 3. Hooks (who does what)
| Piece | Where | Who |
|---|---|---|
| A stand-in for any guardian without a picture (a tall shape in its element's colours with violet eyes, as foes have) | adventure-draw.js `guardian` | engine lead (areas team's go on the file); a bug fix, no flag |
| His act, readable by the drawing: the guardian's phase index kept on the foe (`f.stage`, set where the phase changes) | advfoemoves.js guardian CHOOSE (it already keeps `s.phase` privately) | **foes team** (one line) |
| The view carries `stage` and when it changed; the boss picture is looked for as `boss/word_collector/act<n>/<anim>.png`, falling back to `boss/word_collector/<anim>.png`, then the stand-in | advbattle.js `view`, livebattle-ui.js `bossFrame` | engine lead |
| The act change: its strip plays once when `stage` changes | adventure-draw.js | engine lead |
| The glimpse: when a guardian falls outside the Archive, a spot at the fog's edge, 160-260 px from the player, on open ground in view, for 4 s; never touches anything, never blocks; which of three looks by the area's tier | advbattle.js (where `foe-down` of a guardian is handled) + adventure-draw.js | engine lead |
| All of it only with `feature("adv_collector_look")`, except the stand-in | prototype.js row | engine lead |

No numbers change: the fight, the sim and the run are as today. Tests: the stage path and its fallbacks, the glimpse
on open ground and harmless, nothing new with the flag off.

## 4. Art brief for the asset chat (after the owner picks his base look)
All on Resurrect 64, in Aseprite, game/ART-STYLE.md rules. Same strip layout as the other guardians (square frames
side by side). Path `web/game-art/boss/word_collector/`.

| File | Size | Frames | What |
|---|---|---|---|
| `idle.png`, `attack.png`, `hit.png` | 128 | 4, 6, 2 | Act 1, the Curator: his chosen base look, neat (these three also stand in for any act not yet drawn) |
| `faint.png` | 128 | 6 | the flee (as brief section 10 says) |
| `act2/idle.png`, `act2/attack.png`, `act2/hit.png` | 128 | 4, 6, 2 | Act 2, Unbound: torn coat, ink running, two cracked jars leaking letters |
| `act3/idle.png`, `act3/attack.png`, `act3/hit.png` | 128 | 4, 6, 2 | Act 3, the Collection: coat open like shelves, a ring of jars round him |
| `change2.png`, `change3.png` | 128 | 6 each | the change into act 2 (the coat tears) and act 3 (the coat opens) |
| `glimpse1.png`, `glimpse2.png`, `glimpse3.png` | 64 | 4 each | far off: stand, look, turn, fade. 1 a dark silhouette only; 2 the jars glint; 3 clear, coat patched |

Order: Act 1 set and the flee first (so he's no longer invisible), then acts 2 and 3 with their changes, then the
glimpses. About 15 strips in all: a large art job.

## 5. Steps
1. **Stand-in** for pictureless guardians (bug fix, no flag). Small.
2. **Flag row and the stage hooks** (`f.stage` from the foes team; view, bossFrame path, act change) with tests; it
   shows the stand-in, then each act's art as it arrives. Small-medium.
3. **The glimpses** (engine + draw) with tests and a picture at 390 px. Medium.
4. **Art arrives** from the asset chat in the order above; each strip checked in game at 390 px.
5. **Decision pictures and films for the owner**, then release on his say-so (CHANGELOG, whatis-special, flag).
