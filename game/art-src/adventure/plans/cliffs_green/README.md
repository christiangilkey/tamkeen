# Hill and cliff tiles: `willow`, `meadow`, `shore`

Willow falls (earth and roots), Stormwatch tarn (split slate) and Lantern bay shore (sea-worn rock). Brief:
`adventure-verticality-art-brief.md`, sections 7 and 10. Every tile is 16 x 16, light from the top left. Game files:
`web/game-art/adventure/cliffs/<set>_<name>.png`, each with its `.aseprite` in `game/art-src/adventure/cliffs/`.

- `willow.txt`, `meadow.txt`, `shore.txt`: the drawings, typed by hand, one letter a pixel. `edges.txt`: the rims, back and
  inner corners, side ramps and shadows all three share, and the flecks (`grain`) in the two rocks.
- `plan.py`: what each letter means and each set's colours. `paint.py` only turns letters into colours.
- Tops: meadow's and shore's are typed. Willow's (`*` in the plan) is the original `moss_grass_fill.png` recoloured a step
  lighter by the typed list `topmap`.
- Colours: Resurrect 64, but for willow's earth (the original dirt tile's browns) and shore's sand (the original sand
  tile's shades), which that palette lacks. `*_r64` in `plan.py` holds the version inside the palette.
- `preview.py` lays the tiles on test maps by the rules below; `sample.py` makes the pictures for Chris.

| pieces | what |
|---|---|
| `face_top`, `face_mid`, `face_foot` (64 x 16, 4 variants) and `_end_w`, `_end_e` of each | the tall south face. Two tiles = top + foot, three = top + mid + foot |
| `ramp_s_top`, `ramp_s_mid`, `ramp_s_foot` (32 x 16) | the way up through it |
| `face`, `face_end_w`, `face_end_e`, `corner_sw`, `corner_se`, `ramp_s`, `ramp_w`, `ramp_e` (side ramps 16 x 32, two tiles tall) | the one-tile face: low terraces only |
| `rim_n`, `rim_w`, `rim_e`, `corner_nw`, `corner_ne`, `inner_nw/ne/sw/se`, `ramp_n` | the edges, for both heights |
| `shadow_s`, `shadow_e` | on the lower ground, below a foot and east of a wall |
| `top` (64 x 16, 4 variants), `top_tint` (its first tile alone) | the ground on the hill. `top` repeats less |

## Picking a piece (tall face)

A hill tile is a face tile when lower ground lies one tile (foot) or two tiles (top) south of it; else it is ground.

1. **Face tile**: `face_<row>`, variant `x % 4`. A side is open beside lower ground, or beside a face that ends further
   north (it stands behind): then `_end_w` or `_end_e`. Keep every face run at least two tiles wide.
2. **Ground tile**, first rule that fits. "Low" to the west or east means off the hill, or a `foot` (or `mid`) face tile.
   - north off the hill: `corner_nw` if west is low, `corner_ne` if east is low, else `rim_n` (`x % 2`)
   - west low: `rim_w` (`y % 2`); east low: `rim_e` (`y % 2`)
   - west neighbour is a `face_top`: `inner_sw`; east neighbour: `inner_se`
   - north-west tile off the hill: `inner_nw`; north-east: `inner_ne`
   - else `top`, variant `(x*3 + y*5 + y//2) % 4`
3. **Lower ground**: `shadow_s` under a foot (not under a ramp), else `shadow_e` when its west neighbour is the hill.

One-tile face: `corner_sw`/`corner_se` where the hill goes on further south one tile inward, `face_end_w`/`face_end_e` at
the ends of the southmost row, `face` between (`x % 4`).
