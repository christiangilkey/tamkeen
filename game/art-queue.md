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
| Waystone beam (`waystone_beam.png`, 16 px wide, 4 frames; optional) | engine lead | needs brief |
| Big chest (closed, opening ×3, open) | adv-areas | needs brief |
| Sealed vault, Muffle cart | adv-areas | needs brief |
| Item icons 17-47 (Uncommon, Legendary, Guardian, Fog-touched), 16 px + 32 px | adv-items | needs brief |
| Relic icons (6, + 6 big) | adv-items | needs brief |
| Tier frames, loose-letter counter icon, fog-clock icon | adv-items | needs brief |

## 3. Lantern bay shore

| Piece | Team | Status |
|---|---|---|
| Its common foes (section 6.5), about 22 frames each | adv-foes | needs brief |
| Ground tiles, props, landmark, hazard (the tide line), effects | adv-areas | needs brief |
| Tide leviathan, walking form: idle, attack, hurt, down at 96 px | adv-foes | needs brief |

## 4. The other areas, in run order

| Area | Foes (adv-foes) | Ground, props, landmark, hazard, effects (adv-areas) |
|---|---|---|
| Ember springs | needs brief | needs brief |
| Stormwatch tarn | needs brief | needs brief |
| Crystal grotto (+ the Geode warden) | needs brief | needs brief |
| Mistmere | needs brief | needs brief |
| The Archive (+ the Word Collector, 128 px) | needs brief | needs brief |
| Sunken dungeon, Old fort, Echo mines | needs brief | needs brief |
| Quiet Market, Lost Steps | n/a | needs brief |

Shared pieces that come with the area that first needs them: elite crowns (6 × 4 frames), shrines and places,
doors, secrets and puzzle props, the Collector's skins, the effects strips (ADVENTURE-PLAN.md section 9).
Story art from lore-words only if a story moment needs a picture.

## Done log

| Date | Piece | Commit |
|---|---|---|
| 2026-12-11 | Riptide move icon: whirlpool (owner's pick C) | 917ae4976 |
| 2026-12-11 | Riptide move icon: small inner curl (owner approved) | 388e1f1d6 |
| 2026-12-11 | Willow falls air and ground effects (9 strips) | b9454c1f4 |
