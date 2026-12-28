# The 22 enemies made with PixelLab (approved by the owner, 2026-12-27)

One standing picture per enemy, as he approved it. Their movements are in the game as they were delivered, not redrawn:
`web/game-art/adventure/foes/<kind>/<strip>.png`, listed in `web/js/game/advfoeart.js`, shown with the switch `adv_foe_art`.

- Frames are square and side by side, facing left. Resurrect 64 only, every pixel whole or empty.
- They replace the hand-drawn Quill knight, Shelf golem, Index mites and Collector's jar (never released), whose sources
  are still in `../foes/`. The gargoyle's `idle` is its stone sleep; the picture here is the woken one.
- No walk for the Crystal lurker and the Crossbow scarecrow (they never move), and only idle, hurt and leave for the banner
  and the jar (they don't attack either).
