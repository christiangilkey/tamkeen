# Stormwatch tarn art (areas brief, section 3)

Resurrect 64; sources in `game/art-src/adventure/`, game files in `web/game-art/`.

| Piece | How it was made | Plan |
|---|---|---|
| `prop_watchtower_ruin` (2 looks), `prop_bent_pine`, `prop_cairn`, `prop_tower_bell` (still, ringing), `prop_carved_slate`, `things/iron_rod` (plain, charged), `decal_heather_ring` (4) | typed by hand, pixel by pixel, tones and outline included | `<name>.txt` |
| `heather_fill` (4 tiles) | typed by hand, pixel by pixel | `heather_fill.txt` |
| `heather` (corner sheet) | its edges are the original `tall_grass.png` recoloured; its inside is tile 1 of `heather_fill.txt` | `heather_paint.py` |
| `prop_great_watchtower` | outline, courses, joints, stone tones, bell and moss typed; the script worked out the round shading, stone edges and slates, and took flecks from the original `high_fill.png` | `tower_plan.py`, `tower_paint.py` |

- `keys.txt`: one letter, one colour. `expand.py` turns a typed plan into a picture, one letter one pixel, and adds nothing.
- `scene.py` lays the pieces on a test map beside the original grass, dirt, water, tree, well, rock and bush.
