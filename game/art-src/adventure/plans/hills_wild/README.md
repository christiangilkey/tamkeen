# Hill and cliff sets: snow (then volcanic, marsh, rampart)

Art for hills one tile high (verticality brief, section 7). Each set is a file of letters typed by hand, one letter a
pixel (`snow.py`). `paint.py` only turns letters into colours; `build.py` saves each piece as an `.aseprite` source and
exports the game's PNG from it, then checks it against the plan and the palette (Resurrect 64). `preview.py` lays the
pieces on a test map; `sample_snow.py` makes the sample picture.

Sources: `game/art-src/adventure/cliffs/<set>_<name>.aseprite`. Game files: `web/game-art/adventure/cliffs/<set>_<name>.png`.
Light from the top left.

## What is see-through
- Outside the outline nothing is drawn: the lower ground shows.
- The hill's own top is **not** drawn opaque. It is a light wash (white, alpha 120) over the map's own ground, so the
  top always matches the level. `top_tint` is the same wash as a full tile, with a few brighter grains: draw it on
  every inside tile (and on ring tiles with no lower ground near them). It replaces the code's 13% white wash.
- Do not add another wash on top of the ring pieces or `top_tint`.

## Picking a piece (a cell of the cliff ring; "low" = lower ground there)

| Low sides | Piece |
|---|---|
| north + west / north + east | `corner_nw` / `corner_ne` |
| south + west | `face_end_w` if the cell to the south-east is low too (the long south face starts here), else `corner_sw` |
| south + east | `face_end_e` if the cell to the south-west is low too, else `corner_se` |
| south | `face`, variant `(x * 3 + y) % 4` (any variant may stand beside any other) |
| north | `rim_n`, half `x % 2` |
| west / east | `rim_w` / `rim_e`, half `y % 2` |
| only cornerwise: NW, NE, SW, SE | `inner_nw`, `inner_ne`, `inner_sw`, `inner_se` |

Ramps: `ramp_s`, `ramp_n` (left half on the west cell), `ramp_w`, `ramp_e` (top half on the north cell).

Shadows go on the lower ground **before** the pieces: `shadow_s` at the top of the cell below any south-facing cliff,
`shadow_e` at the left of the cell east of any east-facing cliff. None beside or below a ramp.
