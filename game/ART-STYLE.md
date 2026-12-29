# Tamkeen pixel art: how to match the original ground (2026-11-28)

> **Older guide. Read [ART-DIRECTION.md](ART-DIRECTION.md) first: it wins wherever the two differ.** Still useful here: the
> palette ramps and the drawing rules of 2026-12-04. The recipes and the speckled ground below are the old look.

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

## Palette and drawing rules for every sprite (2026-12-04, Chris)

These come first. Where the older rules further down name other colours (`#120c18`, `GRASS`, `PLANK`, ...), new and
redrawn sprites use the nearest ramp below instead. Chris's words: "Remember, I want all sprites to use this color
pallete now", and "Please remember all of this for the future".

**Palette: Resurrect 64 plus 4, and nothing else.** (2026-12-27, Chris: "You can add about 4 colors to the palette for
the whole game, that's fine." The four are the last in the list: golden tan `d4ac6a` for sand and straw, mid brown
`855341` for paths, trunks and leather, deep warm green `2a6a3c` and mid warm green `3a8443` for grass and leaves.
There are no others.) Every pixel of every sprite is one of these 68 colours (Aseprite palette
file: `game/palette-resurrect64.gpl`). Check each export by script and expect "0 colours off palette".

```
2e222f 3e3546 625565 966c6c ab947a 694f62 7f708a 9babb2 c7dcd0 ffffff 6e2727 b33831
ea4f36 f57d4a ae2334 e83b3b fb6b1d f79617 f9c22b 7a3045 9e4539 cd683d e6904e fbb954
4c3e24 676633 a2a947 d5e04b fbff86 165a4c 239063 1ebc73 91db69 cddf6c 313638 374e4a
547e64 92a984 b2ba90 0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2 323353 484a77 4d65b4 4d9be6
8fd3ff 45293f 6b3e75 905ea9 a884f3 eaaded 753c54 a24b6f cf657f ed8099 831c5d c32454
f04f78 f68181 fca790 fdcbb0
d4ac6a 855341 2a6a3c 3a8443
```

**A test enforces this** (`tests/test_art_palette.py`, tool `tools/game_art/palette_gate.py`): a picture in `web/game-art/` with an opaque pixel off these 68 colours fails. Old art (listed in `game/art-gate/old-art.txt`, a list that only gets shorter) is never reused, copied, edited or matched: it is remade (Chris, 2026-12-25); the original ground tiles stay; and nobody may grant an exception.

Its ramps, darkest first (mix across them for hue-shifted shading: dark ends lean violet, light ends warm):

| Ramp | Colours |
|---|---|
| Outline and deepest shade | `2e222f` (the outline colour for every sprite) |
| Warm grey (stone, bone, hide) | `3e3546 625565 966c6c ab947a` |
| Cool grey (metal, smoke, mist) | `694f62 7f708a 9babb2 c7dcd0 ffffff` |
| Red to gold (fire, rust) | `6e2727 b33831 ea4f36 f57d4a` and `ae2334 e83b3b fb6b1d f79617 f9c22b` |
| Brown to tan (skin, wood, leather) | `7a3045 9e4539 cd683d e6904e fbb954` |
| Olive (moss, old brass) | `4c3e24 676633 a2a947 d5e04b fbff86` |
| Warm green (grass and leaves; light last) | `165a4c 2a6a3c 3a8443 a2a947` |
| Sand | `ab947a d4ac6a fdcbb0` |
| Earth and wood | `4c3e24 855341 966c6c` or `d4ac6a` last |
| Green (leaves, grass) | `165a4c 239063 1ebc73 91db69 cddf6c` |
| Grey green (lichen, sage) | `313638 374e4a 547e64 92a984 b2ba90` |
| Teal (water, sea) | `0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2` |
| Blue (sky, cold) | `323353 484a77 4d65b4 4d9be6 8fd3ff` |
| Violet (magic, night) | `45293f 6b3e75 905ea9 a884f3 eaaded` |
| Rose (flesh, mouths) | `753c54 a24b6f cf657f ed8099` |
| Magenta to peach (gems, light skin) | `831c5d c32454 f04f78 f68181 fca790 fdcbb0` |

**Organic shapes, never basic geometry.** No clean triangles, circles, ovals or spheres as body parts, and no
symmetrical geometric blobs. Silhouettes are irregular and alive: lumps, sags, tufts, a lean, one side different from
the other. Block the silhouette in by gesture, not by stamping shapes.

**No doubles.** Every 1-px outline and line is pixel-perfect:
- where a line steps diagonally, no extra pixel fills the corner (no L of three pixels where two diagonal ones would do);
- no clumps where the line thickens to 2 px (no 2x2 block of line colour);
- steps along a curve change length gradually (3, 3, 2, 2, 1, 1), not jumping about (3, 1, 3).

**Real arms, hands and claws.** Never a bent tube ending in a big round ball. Show a shoulder, an elbow and a wrist
that change the arm's width and direction, and end it in a hand or claw with separate fingers or talons.

Everything else on this page still applies: depth (a lit side, a shadow side, the outline, highlights), sensible
proportions, a silhouette you can read at a glance, light from the top left, flecks of texture.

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
