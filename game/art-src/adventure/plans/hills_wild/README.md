# Hill and cliff sets: snow, volcanic, rampart, marsh

Art for tall hills (verticality brief, section 10) and one-tile terraces (section 7). Each set is a file of letters typed by hand, one letter a
pixel (`snow.py`). `paint.py` only turns letters into colours; `build.py` saves each piece as an `.aseprite` source and
exports the game's PNG from it, then checks it against the plan and the palette (Resurrect 64). `preview.py` lays the
pieces on a test map; `sample_snow.py` makes the sample picture.

Sources: `game/art-src/adventure/cliffs/<set>_<name>.aseprite`. Game files: `web/game-art/adventure/cliffs/<set>_<name>.png`.
Light from the top left.

## What is see-through
- Outside the outline nothing is drawn: the lower ground shows.
- The hill's own top is **not** drawn opaque. It is a light wash (white, alpha 56) over the map's own ground, so the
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

# Tall hills (section 10)

Three rows of tiles: `face_top`, `face_mid`, `face_foot`. Two tiles tall is top + foot, three is top + mid + foot.
Map letters below: `T` the top, `F` the face (it hangs **below** the top's last row), `S` the stairs, `.` lower ground.

- **Row:** no `F`/`S` above it is `top`; none below it is `foot`; otherwise `mid`.
- **Column:** variant `x % 4` in every row, **`x % 8` for `rampart`**: take the sheet's width / 16 (not a mix: the clefts run on from tile to tile and row to row).
- **Ends:** a face's side is open when the neighbour is `.`, or a face that starts higher up (it stands further back).
  Open on the west: `face_<row>_end_w`; on the east: `face_<row>_end_e`. A run of face needs two tiles or more.
  Next to `T`, or to a face that starts lower (in front), use the plain face.
- **Stairs:** `ramp_s_<row>`, left half on the west cell. The same rows as the face beside them.

The top's cells (`T`), first match wins:

| Cell | Piece |
|---|---|
| north `.` and west not `T` / north `.` and east not `T` | `corner_nw` / `corner_ne` |
| west neighbour is a `face_top` cell / east neighbour is one | `inner_sw` / `inner_se` (the lip turns here) |
| north `.` | `rim_n`, half `x % 2` |
| west not `T` / east not `T` | `rim_w` / `rim_e`, half `y % 2` |
| only north-west `.` / only north-east `.` | `inner_nw` / `inner_ne` |
| else | `top`, one of its four tiles: `'0130213102310120'[(x * 5 + y * 7) % 16]` |

`corner_sw`, `corner_se`, `face`, `face_end_*` and `ramp_n/w/e/s` are for one-tile terraces only.
A second level is laid the same way over the first; its wash adds to the first one's, so it comes out a step lighter.
Shadows as above; no `shadow_e` on another face. `preview.py` (`tall_piece`, `lay_tall`) is this table as code.

# The sets

| Set | Plan | Top | Face sheets | Tall |
|---|---|---|---|---|
| `snow` | `snow.py` | see-through wash | 64 wide, 4 variants | 3 tiles |
| `volcanic` | `volcanic.py` | see-through wash | 64 wide, 4 variants | 2 or 3 |
| `rampart` | `rampart.py` | **solid paving**, nothing of the map's own shows | **128 wide, 8 variants** (`face`, `face_top/_mid/_foot`) | 2 or 3 |
| `marsh` | `marsh.py` | see-through wash | 64 wide, 4 variants | 2 at most (`face_mid` is there, but not meant to be used) |

`<set>_top.png` (64 x 16) is the top as four tiles, with typed marks; use it for the inside of a hill. `top_tint` is its first
tile, kept for code that wants just one. The ring pieces already carry the same top.
Each plan says in its first lines what is typed. `expand.py` only copies typed rows and typed stamps into place.
