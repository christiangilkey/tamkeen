# Stormwatch tarn art (areas brief, section 3)

Resurrect 64; sources in `game/art-src/adventure/`, game files in `web/game-art/`. Everything is typed by hand, pixel by
pixel, tones and outlines included, but for two things: the edges of the `heather` corner sheet are the original
`tall_grass.png` recoloured (`heather_paint.py`; its inside is tile 1 of `heather_fill.txt`), and the water, banks and foam of
`tarn_shallows` are the original `shallows` recoloured (`tarn_paint.py`), with typed stones, weed and ripples on top.

| Plan | Picture |
|---|---|
| `prop_great_watchtower.txt`, `prop_watchtower_ruin.txt` (2 looks), `prop_bent_pine.txt`, `prop_cairn.txt`, `prop_tower_bell.txt` (still, ringing), `prop_carved_slate.txt`, `decal_heather_ring.txt` (4) | `battle/terrain/<name>.png` |
| `heather_fill.txt` (two groups of 4 tiles), `slate_shelf_fill.txt`, `peat_fill.txt` | `battle/terrain/<name>.png` |
| `slate_shelf.txt`, `peat.txt` (14 corner tiles each; `sheet16.py` puts them in the sheet's order) | `battle/terrain/<name>.png` |
| `tarn_shallows_marks.txt` (4 tiles, 4 frames each; `tarn_paint.py`) | `battle/terrain/tarn_shallows{,_fill,_anim,_fill_anim}.png` |
| `thing_iron_rod.txt` (plain, charged) | `adventure/things/iron_rod.png` |
| `fx_mist.txt`, `fx_strike_mark.txt` (4 frames of 56 x 56, outer ring 52 across), `fx_bolt.txt` (3 frames) | `adventure/fx/<name>.png` |

- `keys.txt`: one letter, one colour. `expand.py` turns a typed plan into a picture, one letter one pixel, and adds nothing.
- `heather_fill` tiles 5 to 8 (the thick heather) show only once `heather: 2` is in `FILL_GROUPS` (`web/js/game/battlemap.js`).
- `scene.py` and `moor.py` lay the pieces on test maps.
