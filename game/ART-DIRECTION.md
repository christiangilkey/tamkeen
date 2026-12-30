# Tamkeen art direction: the one page every asset follows

Started 2026-12-28 at Chris's request: "we should definitely have that kind of document, so that way all further assets
sort of fit the same aesthetic and they feel like they belong in the game."

**Read this first, before drawing, generating, animating or placing anything in the game.** It wins over every older
guide (`ART-STYLE.md`, `CREATURE_DESIGN.md`, the briefs). Chris's newest word wins over this page: then change this page.
[C] = Chris decided it. [H] = the hub's working rule, which he may overrule.

## 1. The look in one paragraph

A living 16-bit world: rich colour, clear shapes, real light. The balance of detail and simplicity of Final Fantasy VIII's
monster sprites [C], with player creatures slightly cuter [C]. Everything can be recognised at phone size at a glance.
Nothing looks like a grid, a sticker, a blob or a recolour. Style is borrowed, never designs: no copying or uploading
other games' art [H].

## 2. The test for every asset

Lay it beside the approved pieces in section 10, at the same scale, on the ground where it will stand. Then ask:
1. Can you tell what it is in one second, without a label? [C, said about ground]
2. Would someone believe the same artist made all of it?
3. Is the light from the top left, the outline the same, the colour count close?
4. Does it look alive, or flat and boring? [C]
5. Is it better than what it replaces? If it's only different, it isn't finished. [H]
6. Is every pixel the same size as the pixels around it? Measure it, don't guess. [C]

## 3. Colour [C]

- **68 colours, no exceptions**: the 64 of Resurrect 64 (`game/palette-resurrect64.gpl`, ramps in `ART-STYLE.md`) plus four:
  golden tan `d4ac6a`, mid brown `855341`, deep warm green `2a6a3c`, mid warm green `3a8443`.
- Outline `2e222f`, one pixel. Shadows lean violet, lights lean warm.
- One creature or object: about 8 to 15 colours. Three to four main colours, each in light, middle and shadow. [H]
- Neighbouring grounds must differ in brightness, not only in hue. Turn the picture grey to check. [H]

## 4. One pixel size everywhere [C]

Chris, 2026-12-28: "We should just pick one and stick to it everywhere, but it should be pretty detailed, so that way we have
enough room to express ideas." And: "we're not doing this chunky pixel thing ... keeping pixels the same size across everything."

- **One art pixel = 2 screen pixels on a phone** [H, the size; C, that there is only one]. It holds for pictures, frames, signs,
  numbers, buttons, cards, stone, bronze, effects and everything that floats over a creature.
- No chunky pieces beside fine ones. A sword sign, its number and the picture above it share one pixel size.
- Draw at the final size. Never enlarge, shrink, stretch or turn finished art by a fraction; make a new drawing instead.
- A small thing is drawn with fewer pixels, not with smaller or larger ones.
- Use the finer grid for real detail: a sword has a blade and a hilt, an hourglass has sand.
- Exceptions: writing. Words being studied, sentences and long names use clear, normal or finer letters, because reading comes first. [H]
- Before showing anything: measure the pixel size of each part and write it into the report. [H]
- Still to fix: in battles the player's creature is drawn finer than the ground and the enemies; how is Chris's choice (section 11).

## 5. Shape and light

- Light from the top left, always. [C]
- Organic shapes; no plain circles, triangles or boxes as body parts. [C]
- Clean one-pixel lines, no doubles, no scattered single pixels. [C]
- Real shoulders, elbows, wrists, hands and claws; no tubes with balls at the end. No humped backs, no zombies. [C]
- Everything is joined to something. No floating limbs. [C]
- Big light and dark first, then parts, then detail. [H]
- True pixels only: never scale up, blur or fade the edges (section 4).

## 6. What each kind of asset needs

**Creatures.** Match their legend, or the story is changed to fit [C]. No two of one element look like the same animal [C].
Egg, baby and grown form clearly belong together.
Skins are effects painted by code over the same pictures, never redrawn frame by frame; every skin works on every creature,
in every movement [C]. Player creatures face right, enemies left.

**Enemies.** One job each, visible in the body. Dark ones get a thin light rim on dark ground.

**Bosses.** El Testigo is the bar for quality [C]. Load the `boss-design` skill; see section 7 for movement. Each has its own place, way in,
reveal and ending. A Marid comes from a lamp [C]. A stronger colour version recolours the whole boss, his figure and all his effects [C].
A body made of a real material behaves like it: the papyrus serpent is one unbroken strip of paper, equally wide standing and
lying, that curls over and shows its back at each turn [C].

**Clothes.** Drawn for each creature, never one shared picture [C]. A shirt covers the whole torso, goes under the head and round the
belly, hugs the body and presses fur flat; on four legs it ends two thirds of the way down the back, with short sleeves on the
front legs only [C]. Hem and neck stay on the same place of the body in every frame; loose cloth trails behind, never droops [C].
Way of making: PixelLab draws the creature in a plain white shirt, only the shirt is taken over, patterns are laid on it [C]. Nothing
growing on the body (mushrooms, flowers, moss) shows through or on top of the shirt [C].

**Ground.** Covered edge to edge in its own material, with light and depth: blades, ridges, crumbs, leaves, stones [C]. Never
a flat colour with a few things on it [C]. Drawn as full texture scenes in PixelLab; scripts only join pieces and match colours [C].
A 48 px square without a label must be recognisable.

**Edges.** Tiles count underneath, but nobody sees them: curved, uneven borders where one ground grows into the next [C].

**What people built is straight.** Paving, planks, tiles, carpets and walls follow the map's tiles: straight edges, square
corners, stones and boards in rows, a border or frame round them [C, on the market]. Big, warm, worn flagstones, not a pale
brick wall [C]. Only what grew (grass, earth, water, rock) has uneven edges. Bare earth gets a quiet texture, no blotches [C].

**Water.** Light and see-through where you can walk, deep blue where you can't, a thin line of light between; foam that runs
up the shore and draws back [C]. No hard bands, no rows of dashes [C].

**Depth in objects.** What makes a piece good is depth [C]. Furniture, signs, carts, lamps, barrels, banners, wells and buildings
show it: a lit top face, a front face in middle tone, a dark side and underside; three to four tones per material; a shadow under
every overhang; round things shaded round, cloth in folds; two or three bright highlights; the parts inside can be told apart. A flat
brown shape with an outline is unfinished. The creatures' "large calm flat areas" do NOT hold for objects. Bar: at least the depth of
the piece it replaces, side by side at the same scale.

**Texture: you can tell what it feels like just by looking [C].** "Things should have depth and texture." Rough bark, smooth worn
stone, cold metal with a hard glint, soft cloth, brittle straw, crusty bread, glazed clay: each material gets its own marks and its
own kind of highlight. Test: cover the shape, look at a small square, and name the material and how it would feel to touch.

**Trees, rocks, plants, props.** The approved set: soft willows, leaning palms, cracked boulders [C]. Several sizes, in groups, never in rows.

**Places.** Adventure maps keep their layouts [C]. New levels need big shapes, their own danger, somewhere to go inside and
something to find [C]. The village gets a new, natural layout; Muffles and cottages stay [C].

**Every game shares one world.** Fishing and farming use the same water, ground, edges, trees and props as Adventure and the
village [C]. One set of pictures, not a copy per game.

**Effects and warnings.** The ground itself reacts: cracks, fog, water, sparks, exactly where it will hurt, with a thin white
timing line [C]. No full-screen flash, no blinking [H].

**Battle screens.** All fights share one layout and look [C]: dark carved stone and worn bronze, shaded, with a pool of light round the
cards [C]; the Jump button red [C]; clear gaps between the parts [C]. Counters are a sign and a number, not a sentence [C].

**Battle cards.** Magic papyrus in a frame of the element's colour, held as a fanned hand [C]. Every move has its own painted scene: one
clear subject, in motion, on dark ground [C]. The move's picture breaks into pixels and becomes the word [C]. Over the creature a
glowing card in the creature's own fine pixels shoots up and burns up; nothing flies from it at the foe, the creature then attacks [C].

**Other buttons and icons in the game.** The menus' teal and pixel icons, never light blue or line icons [C]. The app itself follows `DESIGN.md`.

**Light.** Daylight with soft sun shafts [C]. Dusk, night and caves stay readable.

## 7. Movement

- The same character in every frame: size, markings, number of limbs. [C]
- **In a resting loop the head is one unchanged picture.** Eyes never change shape or place, apart from one blink. [C]
- An attack must read as an attack: wind-up, one clear strike, recovery. The strike frame works as a black shape. [C for the first half]
- The body does the work: legs, back and weight move, not only the mouth or the weapon. [H]
- Slithering things slither; flyers fly. [C]
- Loops close. Feet stay planted. Belly, stripes and carried things never jump or vanish. [C]

## 8. Never

- Old art reused, copied, traced or recoloured into new art [C]. (Kept as they are for now: Muffles, cottages, the inside of the habitat.)
- Caricatures of any people; symbols of a living faith, a country or an army; shapes that read as letters or as something rude. [H]
- Placeholders shown to Chris without a label, or unfinished art shown as finished. [C]

## 9. How a piece gets made

1. Read this page, then the brief. For PixelLab: `PIXELLAB-RECIPE.md` in the hub's notes folder.
2. Make ONE sample on its real background, beside approved pieces. Not the whole set.
3. Measure: 0 colours off the 68, clean edges, faces unchanged between frames.
4. Look at every frame enlarged, then at phone size.
5. The hub checks it, then Chris decides. Only then the rest of the set.

## 10. Approved: compare with these

Pictures in `decision-pictures/` beside the project:
- Creatures: `creature-standing-1.png`, `creature-moves-3.gif` (Bulgasari's punch is the standard for attacks)
- Boss: `testigo-attacks.gif`. A boss's place: `geode-place-art-1.png`
- Enemies and warnings, in the game: `new-foes-in-game.png`, `new-foes-warnings.gif`
- Water: `water-1.png`. Ground: sand on the shore in `ground-texture-3.png` (its grass is being redone with more depth, Chris 2026-12-28)
- Trees and rocks: `props-1.png`
- Move pictures on cards: `card-art-all-1.png`. The card over the creature: `card-over-3.gif`.
- Battle frame and cards at the shared pixel size: `density-3.png`. Snow, cave, volcano and pond props: `props-rest-1.png`. Battle screen look: `stone-in-game-1.png` (its pixels are still too large)
- Shirts: `shirts-moving-1.gif` (but without Shadavar's mushrooms on the cloth), `proofs/whiteshirt-2.png`

## 11. Still open

- Grounds of Willow falls (moss, path earth, roots, forest floor, rock), then every other map.
- The village's new layout and which of its things are replaced.
- Fishing spots and the farm: moving to the new water, ground and props.
- Battlefield: one pixel size for creatures, ground and enemies, by a closer view or by redrawn creatures.
- The battle screens' 78 pieces, redrawn at the one pixel size.
- Wearable items: shirts are being made now; the other items follow.
- The habitat's inside: left as it is; may look out of place later.

## Changes

- 2026-12-28: first version, gathered from Chris's decisions since 2026-12-04.
- 2026-12-28: fishing and farming share the new water, ground and assets (Chris).
- 2026-12-28: skins work on all new creatures through one effect system (Chris).
- 2026-12-28: one pixel size everywhere (Chris); battle screens, battle cards, clothes, boss colour versions, the paper serpent.
- 2026-12-28: built floors are straight and structured, grown ground is organic (Chris, on the market).
- 2026-12-28: depth in objects; Chris preferred today's bench, lamp, carts, table, barrel, banner and well to our flat new ones.
- 2026-12-28: map art live in the game today stays wherever it is better; a new piece goes in only if it clearly wins beside it (Chris).
