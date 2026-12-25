# Canyon low ledges and steps (brief b3)

The low set is for terraces one level up from the canyon floor (Cíbola's `PLAN.ledge` and the `rim`, the hill tiles
`advheight.js` makes). A low ledge is a step of the same rock as the tall cliff, so it reuses the tall set's pieces
wherever it can. The only new hand-drawn art here is the four ramps and the top wash.

All sheets are in `web/game-art/adventure/cliffs/`, tiles 16x16, Resurrect 64 colours only, light from the top left.

## Sheets

| File | Size | What it holds |
|---|---|---|
| `canyon_face.png` | 208x16 | 13 face tiles, one tile high: the tall face's top band (rows 0-9 of its top row) over its foot band (rows 10-15 of its foot row). Pick column `x % 13` so a long face never repeats. |
| `canyon_face_ends.png` | 80x16 | One tile high: `end_w`, `end_e`, `inner_w`, `inner_e`, `pillar` (columns 0-4), cut from the tall end pieces the same way. `corner_sw` and `corner_se` are `end_w` and `end_e`. |
| `canyon_ramps.png` | 64x48 | `ramp_s` (0,0) 32x16, `ramp_n` (32,0) 32x16, `ramp_w` (0,16) 16x32, `ramp_e` (16,16) 16x32, `top_tint` (32,16) 16x16. |
| `canyon_shadow_s.png` | 16x10 | Shadow the face throws on the floor tile south of it (`#45293f`, fading). |
| `canyon_shadow_e.png` | 6x16 | Shadow on the floor tile east of the ledge. |
| `canyon_tall_top.png` | (tall set) | The rock ring round the ledge's top uses the tall set's top tiles as they are. |

## Ramps

Each ramp is pasted whole on the tiles it covers, on the ledge's edge. Its kerbs are the cut ends of the face, so it
sits between face tiles (or ring tiles) without a seam.

- `ramp_s`: 2 tiles wide, 1 tall, in the south face row: three treads going down to the south, bright worn nosings.
- `ramp_n`: 2 wide, 1 tall, in the north ring row: treads going down to the north, far edges catching the light.
- `ramp_w`: 1 wide, 2 tall, in the west ring column: steps down to the west, risers lit (they face the light).
- `ramp_e`: 1 wide, 2 tall, in the east ring column: steps down to the east, risers in shade.
- On the side ramps each lower tread is a step darker and every riser has a dark crease at its foot, so they read
  as steps, not planks.

`top_tint` is a faint warm wash (alpha 0x22-0x3a of `#fbb954`) laid over the ledge's walkable tiles, so the top reads
a little brighter than the floor. Draw it over the floor tile, under anything standing on it.

## Picking the pieces (one ledge)

For each tile of the ledge (a hill tile one level up):

1. **Ramp** tiles: paste the ramp once at its top-left tile, then skip the other tiles it covers.
2. **Inside** tiles (all 8 neighbours are ledge): floor tile, then `top_tint`.
3. **Face** tiles: on the ring and the tile south of it is floor. Look at the tile west and the tile east:
   - both floor: `pillar`;
   - west floor: `end_w`; east floor: `end_e`;
   - west is ledge top or ring (not face): `inner_w`; east: `inner_e`;
   - otherwise (face or ramp_s both sides): `canyon_face` column `x % 13`.
4. **Ring** tiles (on the ring, not a face): the tall set's top tiles. Open north (floor above) = `n_*`; open west or
   east (floor or a face tile at that side) = `w_*` / `e_*`; mixes = `nw`, `ne`, `we`, `nwe`; none open = `fill_a-d`
   by `(x*5 + y*3) % 4`; the `_a`/`_b` pairs by `(x + y) % 2`. Where the tile to the west (or east) is ring and the
   tile north of that is floor, lay `inner_nw` (or `inner_ne`) over it.
5. **Floor** tiles next to the ledge: `canyon_shadow_s` under a face or `ramp_s` tile to the north;
   `canyon_shadow_e` when the tile to the west is ledge.

`preview.py` lays out a test ledge with these exact rules (cut corners, a ramp on every side) and is the reference for
the code. These are the same rules as the tall set's (`../canyon_tall/README.md`), with one-tile-high faces.

## Files here

- `ramps.txt`: the hand-typed ramp plan (RAMP tone digits, `TINT` alpha letters). Its header lists the tones.
- `build.py`: transport only. Writes the ramp sheet from `ramps.txt`, cuts the one-high face and ends out of the
  tall sheets, and writes the two shadows.
  `python game/art-src/adventure/plans/canyon_low/build.py web/game-art/adventure/cliffs OUTDIR`
- `preview.py`: the test ledge. `python game/art-src/adventure/plans/canyon_low/preview.py SHEETDIR OUT.png`
- The ramp sheet was drawn in Aseprite from `ramps.txt`: `game/art-src/adventure/cliffs/canyon_ramps.aseprite`
  (its export matches the plan pixel for pixel).
