# The guild tavern's hand plans (redrawn 2026-11-29 to game/ART-STYLE.md; the owner: "tavern redraw good")

Each `.py` places hand-typed rows and writes a `*_v2.txt` plan (SIZE, letter=#colour, rows). Run from this folder:
`../../../../.venv/Scripts/python room_surfaces.py` (and `room_props.py`, `sprites.py`).

| Picture | Plan | How it went into Aseprite |
|---|---|---|
| `room.png` 400 x 200 | `room_surfaces_v2.txt` (walls, floor, ceiling, beam, posts, chimney, firebox, hearthstone, window sky, rug) and `room_props_v2.txt` (counter, shelves and bottles, barrels, window frame, banner, mantel, sconces, logs) | imported from the plan pictures as two layers (method B, the main chat's OK) |
| `fire.png` 4 x 32 x 26, `flame.png` 4 x 5 x 7, `table_round.png` 44 x 30, `table_long.png` 84 x 30, `stool.png` 14 x 14 | `sprites.py` | drawn pixel by pixel with draw_pixels (method A) |

Every export was 0 px off its plan. Sizes and places are the old ones, so `web/js/game/tavernrules.js` is unchanged.
`tools/game_art/tavern.py` made the first art and is superseded: don't run its `build`.
