# Stormwatch tarn art (areas brief, section 3)

Hand-typed plans, painted into layers and built in Aseprite (Resurrect 64). The Python files only turn a plan into
pixels; every shape, course, stone tone, slate and heather cushion is typed in the `_plan.py` files.

| Piece | Plan | Aseprite source | Game file |
|---|---|---|---|
| Great watchtower, 48x112 | `tower_plan.py` | `../../prop_great_watchtower.aseprite` | `battle/terrain/prop_great_watchtower.png` |
| Heather, corner sheet and 4 fills | `heather_plan.py` | `../../heather.aseprite`, `../../heather_fill.aseprite` | `battle/terrain/heather.png`, `heather_fill.png` |

- The tower's stone flecks are the original `high_fill.png`'s, moved one shade (as on the approved canyon wall).
- The heather's edge is the original `tall_grass.png`'s edge in heather colours; the inside is new.
- `scene.py` lays the pieces on a test map beside the original grass, dirt, water and trees.
