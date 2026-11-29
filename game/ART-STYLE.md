# Tamkeen pixel art: how to match the original ground (2026-11-28)

**In plain words.** The grass, dirt paths and water that Chris likes were never drawn freehand. They came from small
Python "recipes" in `game/art-src/terrain/` that place every pixel by a few fixed rules. The newer pieces (the Lantern
Cove houses and the festival treat cart) were typed out as pixel grids. They borrow the same colours, but they break
those rules, so they look smoother, flatter and more like stickers than the ground they stand on. This page writes the
rules down so that anything drawn by hand in Aseprite matches the ground.

This has happened once before. On 2026-11-26 Chris said "the art for the buildings don't match the art for the
backgrounds/terrain". The farm buildings were then redrawn to these rules (`farm_buildings.py`), and the before/after
showed the fix. The flat "before" fruit tree has the same problem as today's hill house.

Pictures (side-session notes folder `local_baaec0af-…`): `art-style-1-original-vs-new.png` (originals, new pieces and
x10 close-ups, all on the real grass), `art-style-2-cart-redraw.png` (the treat cart redrawn by hand to these rules).

## Where the originals come from

| What | Recipe file | Built PNGs |
|---|---|---|
| Ground: grass, dirt, sand, snow, water, mud, cobbles, … (16x16 dual-grid tiles + fills) | `terrain/terrain.py` | `web/game-art/battle/terrain/<id>.png`, `<id>_fill.png` |
| Shared helpers: ramps, speckle, seamless noise, stamps | `terrain/pix.py` | |
| Props: trees, rocks, bushes (ball/cylinder/facet shading) | `terrain/props.py` | `prop_*.png` |
| Wooden and iron things: cart, well, barrel, crate, haystack | `terrain/props_more.py` | `prop_*.png` |
| Village: stalls, vendor carts, signs, lamp posts, roofs, fountain, farmland | `terrain/village_props.py`, `village_ground.py` | `prop_*.png`, `roof_*.png` |
| Farm buildings (the 2026-11-26 redraw) | `terrain/farm_buildings.py` | `web/game-art/farm/*.png` |

Run: `.venv/Scripts/python game/art-src/terrain/terrain.py build <id> --aseprite` (also writes the `.aseprite`
source); previews in `game/art-src/terrain/preview/`. The palettes below are copied from these files: take colours
from there, not from memory.

## What the originals measure, and what the new pieces measure

| | Originals (cart, vendor cart, well, ground) | New (treat cart, hill house, tiny hut) |
|---|---|---|
| Colours in one 32x32 prop | 30-52 | 15-17 (a whole house!) |
| Interior pixels that differ from their neighbours ("flecks") | 45-60% on props, ~40% on grass and dirt | 10-30% |
| Same-colour run inside a shape | average 1.5 px, 9 in 10 runs are 3 px or less | average 4 px, many 6-18 px |
| Outline | one colour, `#120c18`, 1 px, only round the outside; the ground has none | black lines round every part inside; the festival uses a brown `#1e120e` |
| Light | always the top left: left/top faces lighter, right/bottom darker | uneven: the cart's right end is as light as its left, the dome is a flat green |

## The rules

1. **Palette: long ramps, hue-shifted.** Every material is a ramp of 6-9 shades, darkest first. The dark end leans
   cool (violet, teal, navy) and the light end leans warm (yellow, cream). Use the existing ramps:
   - `GRASS #10262a #173a32 #1f5236 #2a6a3c #3a8443 #559d4b #7db756 #b0d36c` (ground body is `#2a6a3c`)
   - `DIRT #24161e #3a2228 #52302c #6c4232 #88583c #a4724a #bf8f5e #d8ae7a` (body `#6c4232`)
   - `SHALLOW #0e2c48 #134060 #18587a #1f7290 #2a8ca2 #44a8b4 #72c6c6 #b4e6de #f0fff8` (body `#2a8ca2`); `DEEP`,
     `BANK`, `SAND`, `SNOW`, `ROCK`, `STONE` in `terrain.py`
   - `PLANK #1e120e #2e1c14 #46291a #5e3a22 #7a4e2c #966636 #b28048 #cc9e62 #e2bc84`, `IRON`, `HAY`, `ROOF`, `CLOTH`,
     `GOLD`, `ROPE`, `SACK` in `props_more.py`; `CANVAS`, `TEAL`, `APPLE`, … in `village_props.py`; `LEAF`, `BARK`,
     `MOSS` in `props.py`.
   - A new material gets its own 7-9 step ramp built the same way (dark end towards violet `#140a26`, light end towards
     warm cream), muted, never neon. Bright accents (holly red, gold) stay small.
   - **Greens on anything that stands on the grass** (turf roofs, hedges, ivy, a hill) use `GRASS` or `LEAF`, so they
     read as the same grass. The hill house used the brighter, yellower moss green `#6a9a40` as a flat fill.
2. **At least 4 shades per part.** A lit edge (top or left), the body, the shade, and a deep shade or crease. Wood is
   boards: each board has a 1 px lit top edge, 2-3 body shades, and a 1 px dark gap under it.
3. **Texture is 1-2 px flecks, everywhere.** Start from the body shade and scatter 1-2 px clumps: about 20% of the area
   one shade darker, 12-16% one shade lighter, 3-4% two shades away. Put the lighter flecks on the lit side and the
   darker ones on the shaded side. Nothing repeats exactly: vary every board, shingle, stone and row. Inside a shape,
   no run of one colour longer than about 4 px, except a deliberate straight line (a board's lit top edge).
4. **One outline, outside only.** `#120c18`, 1 px, round the silhouette. Never draw dark lines between parts inside.
   Separate them by a step in shade, plus a 1 px cast shade on the part behind, to its lower right. A real hole (between
   spokes, an open window) uses the ramp's darkest shade, not the outline colour. Ground tiles have no outline.
5. **Light from the top left, view from three-quarters above.** Left and top faces 1-2 shades lighter, right and bottom
   faces 1-2 darker. Round things are shaded like a ball or a cylinder, highlight up-left. Under every object a soft
   see-through ground shadow `#140a26` at alpha 110 (`#140a266e`), an ellipse 2-3 px tall, shifted to the lower right.
   Raised things show their south face; dips show their far (north) bank.
6. **Scale: 16 px tiles, 1 art pixel = 1 game pixel.** Props are 1-3 tiles wide (32 px for two tiles) and stand on the
   bottom edge of their picture. Never scale up chunky pixels.
7. **Break the edges up.**
   - Grass is a low bump: a lit rim along its top, a 2 px dark underside on the south edge, blades poking out past the
     edge, a soft 1 px shadow just below it.
   - A dirt path sits a touch lower: its north and west rims in shade, its south rim lit.
   - Water sits in a bank: a 3 px brown bank face (`BANK`) along the north edge, a dark water line under it, a pale foam
     lip on the south edge with paler shallows just inside it, waves as short dark troughs with a lit crest above.
   - Soft things (turf, hay, leaves, snow on a roof) get an uneven silhouette: a 1 px bump every 2-4 px, a few tufts
     above the line. Built things keep straight lines but with worn corners and the odd chipped board.
8. **Small, sparse details.** On the ground: about 9 little grass tufts per 16x16 tile (a dark root with a shadow to its
   right, a lighter stalk, a lit tip) and 1-2 tiny stamps (a 2x2 pebble, a flower, a twig), each with a 1 px shadow to
   its lower right. On objects: about one small detail per 8x8 area (a nail, a knot, a crack, a fleck of moss), not big
   symbols. A sign is a small `CANVAS` board with a tiny painted picture, not a black-framed box.

**These rules can be met by hand.** Chris liked the lighthouse, and it was typed as a grid too. It works because it
follows most of these rules: a round tower shaded darker on the right, specks on the plaster, rocks in bands of shade.
The method was never the problem. The rules are what matter.

## How to draw a piece by hand in Aseprite (MCP)

1. Canvas at the final size. Load only the ramps you need into the palette (`set_palette`), copied from the recipe files.
2. Block in each part's silhouette with its body shade.
3. Shade by planes: up-left +1/+2, down-right -1/-2, creases -2/-3. Shade round parts as a ball or cylinder.
4. Texture pass: 1-2 px flecks as in rule 3 (`draw_pixels`). Lighter flecks on the lit side.
5. Small details, each with its 1 px shadow to the lower right.
6. Cast shades where a part in front overlaps one behind (1-2 shades darker, lower right).
7. Outline pass: `#120c18` outside the silhouette only.
8. Ground shadow on its own layer, `#140a266e`.
9. **Check it on the real ground** before showing Chris: paste it on `grass_fill.png` beside an original prop
   (`prop_vendor_cart.png` or `prop_well.png`), at x1 and x4. Count the colours (a 32x32 prop should have 30+), look for
   dark lines inside it, check the right side is darker than the left, and look for long flat runs.

## Scripts or by hand?

New art stays hand-drawn in Aseprite through the MCP. On 2026-11-27 Chris asked that new sprites be "made in
aseprite and actually legitamate", meaning not from Python generators. The method he approved is a per-pixel plan
written by hand (`plans/*.txt`), drawn through the MCP with `draw_pixels`, the export matching the plan exactly. The
recipes above still run and are where every rule here comes from, but running them for new art needs his OK. The
choices, for him to make:

- **A. By hand, following this page.** No OK needed; the default.
- **B. By hand, starting from the real tiles.** Import a patch of `grass_fill.png`, `dirt_fill.png` or
  `shallows_fill.png` into Aseprite (`import_image`) as the starting texture for a turf roof, a path or water, then
  shape and shade it by hand. The greens and specks then match exactly. Recommended for anything ground-like, but
  ask him first, because it starts from script-made pixels.
- **C. Run a recipe** (`terrain.py`, `props.py`, `farm_buildings.py`) to make a texture or a whole prop. This is how
  the originals were made. Only with his explicit OK for that batch.

**Worked example:** `game/art-src/style-test/treat_cart.txt` (the hand plan) and `treat_cart.aseprite` (drawn
through the MCP, the export matching the plan with 0 pixels off). It is the festival treat cart redrawn to this page:
31 shades (was 15), no dark lines inside, boards with lit tops and dark gaps, round spoked wheels with iron tyres, a
small painted sign. It is a test only, not wired into the game.
