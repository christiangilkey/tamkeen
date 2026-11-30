# The guild tavern's hand plans (redrawn 2026-11-29 to game/ART-STYLE.md; the owner: "tavern redraw good")

Each `.py` places hand-typed rows and writes a `*_v2.txt` plan (SIZE, letter=#colour, rows). Run from this folder:
`../../../../.venv/Scripts/python room_surfaces.py` (and `room_props.py`, `sprites.py`).

| Picture | Plan | How it went into Aseprite |
|---|---|---|
| `room.png` 400 x 200 | `room_surfaces_v2.txt` (walls, floor, ceiling, beam, posts, chimney, firebox, hearthstone, window sky, rug) and `room_props_v2.txt` (counter, shelves and bottles, barrels, window frame, banner, mantel, sconces, logs) | imported from the plan pictures as two layers (method B, the main chat's OK) |
| `window_day.png`, `window_dawn.png`, `window_dusk.png`, `window_night.png` 39 x 43, drawn at (139, 35) over `room.png` by the indoor lighting (2026-11-30: by day the window showed stars) | `window_views.py` writes `window_<time>_v2.txt`: one village scene (far hills, a tree, a cottage, the meadow) with its own sky and colours per time; see-through over the frame and the fern | the shared scene blocked in and placed pixel by pixel once in an indexed sprite, each time's clouds, sun or moon and stars added by hand, then that time's palette (method A) |
| `fire.png` 4 x 32 x 26, `flame.png` 4 x 5 x 7, `table_round.png` 44 x 30, `table_long.png` 84 x 30, `stool.png` 14 x 14 | `sprites.py` | drawn pixel by pixel with draw_pixels (method A) |

Every export was 0 px off its plan. Sizes and places are the old ones, so `web/js/game/tavernrules.js` is unchanged.
`tools/game_art/tavern.py` made the first art and is superseded: don't run its `build`.
