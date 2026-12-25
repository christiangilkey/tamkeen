# Tall canyon wall (sample A): tile sheets and how to pick pieces

Art for the Canyon adventure's tall cliff (brief b2 and f1). Drawn in Aseprite from the
hand-typed plan in `plan.py`; `paint.py` only expands that plan into sheets, and `preview.py`
lays the sheets out on test maps with the rules below.

Sources: `game/art-src/adventure/cliffs/*.aseprite`. Game files: `web/game-art/adventure/cliffs/*.png`.
All tiles are 16x16. Light comes from the top left. Resurrect 64 colours only.

## Sheets

| File | Size | Layout |
|---|---|---|
| `canyon_tall_face.png` | 208x48 | 13 columns x 3 rows. Rows: `top` (y 0-15), `mid` (16-31), `foot` (32-47). The strip wraps, so column `tx % 13` never repeats inside 13 tiles. |
| `canyon_tall_face_ends.png` | 80x48 | 5 columns x 3 rows (same rows as above). Columns: `end_w`, `end_e`, `inner_w`, `inner_e`, `pillar`. |
| `canyon_tall_top.png` | 64x64 | 16 tiles, read left to right then down: `fill_a`, `fill_b`, `fill_c`, `fill_d`, `n_a`, `n_b`, `w_a`, `w_b`, `e_a`, `e_b`, `nw`, `ne`, `we`, `nwe`, `inner_nw`, `inner_ne`. The last two are overlays (mostly transparent). |
| `canyon_tall_shadow_s.png` | 16x16 | Shadow the wall casts on the floor tile below its foot (transparent, dithered). |
| `canyon_tall_shadow_e.png` | 8x16 | Shadow on the left edge of a floor tile whose west neighbour is rock. |

The top is quieter and redder than the walkable ground beside it (Chris's pick B, 2026-12-24; trial picture
`decision-pictures/canyon-rock-top-trial.png`). Base `#b33831`, a soft darker grain (`#9e4539`, `#7a3045`), and rare
`#cd683d` glints; no bright specks or moss. The bright rim and edge strips are unchanged. The walkable terrace
(`slickrock`, base `#cd683d` with `#e6904e` specks) and the low floor (`red_earth`, base `#9e4539`) stay as they are,
so the rock top must not be drawn in either of their mixes. In the face strip's broken top chunks, the top shows in
the same base (`TOP_SHOWS` in `plan.py`).

Every face row starts and ends with its clefts at the same place, so any row type stacks on any other,
and any two face columns (or a face column and an end piece) join.

## Map letters

`T` = cliff top (walkable high ground), `F` = cliff face, `.` = floor. A face is up to three tiles high.

## Picking a face tile (an `F` cell)

1. Row type, from the cells above and below:
   - above not `F`, below `F` -> `top`
   - above `F`, below `F` -> `mid`
   - above `F`, below not `F` -> `foot`
   - neither is `F` (a face one tile high) -> rows 0-9 of the `top` piece, then rows 10-15 of the `foot` piece.
2. Each side (west and east), from the neighbour cell:
   - `.` -> **open**
   - `T` -> **inner**
   - `F` -> **same** if both faces start on the same top row; **inner** if the neighbour's face starts lower (it is in front); **open** if it starts higher (it is behind).
3. Piece:
   - both sides open -> `pillar`
   - west open -> `end_w`; east open -> `end_e`
   - west inner -> `inner_w`; east inner -> `inner_e`
   - otherwise -> face strip column `tx % 13`

## Picking a top tile (a `T` cell)

North counts as open when the cell above is `.`. West and east count as open when the neighbour is `.` or `F`.

| North, West, East open | Tile |
|---|---|
| none | fill, variant `(x*5 + y*3) % 4` (`fill_a`..`fill_d`) |
| N | `n_a` / `n_b` |
| W | `w_a` / `w_b` |
| E | `e_a` / `e_b` |
| N + W | `nw` |
| N + E | `ne` |
| W + E | `we` |
| N + W + E | `nwe` |

Two-variant tiles use `(x + y) % 2`.

Overlays, drawn on top of the tile: `inner_nw` when north is not open (`T` or `F`), west is not open
(`T`) and the cell north-west is `.`; `inner_ne` the same on the east side.

At the map border, when the level's edge is solid rock, treat cells off the map as rock: a face's side
off the map counts as **same**, and a top tile's west side at x = 0 counts as not open.

## Floor shadows

- Floor cell directly below a face cell: draw `canyon_tall_shadow_s` over it.
- Floor cell whose west neighbour is `T` or `F`: draw `canyon_tall_shadow_e` at its left edge.
