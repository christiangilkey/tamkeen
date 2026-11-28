"""The young-plant growth stage (the owner, 2026-11-28: a 5th stage; tomato and basil first, then "draw the other 35
crops in the same hand-drawn way"). One 16 x 24 frame per crop, in crops.png's own style: the same outline and greens
(#1e2418 outline; #a8d870, #7ab84e, #4f8a3c, #2f5e2a leaf; #3d6e2e stem), each crop's own colours where it shows
them, the stem's foot where the sprout's is (column 8, row 22), lit from the upper left. It comes between the sprout
(two seed leaves) and the growing plant, so it reads as the plant finding its shape, smaller than the growing frame.

Each crop is drawn from its family (the families crops.png's growing frames already share), with what tells it apart:
- root crops (carrot, radish, potato, beet, sweet potato, turnip, parsnip, rainbow carrot): a young tuft of three
  leafy sprigs; the root's shoulder just showing at the soil in its own colours (none for the potato, whose tubers
  stay underground);
- bulbs (onion, garlic, leek): three straight blades, the bulb's shoulder in its colour; the leek's blades broader;
- rosettes (lettuce, cabbage, kale, and basil): two pairs of leaves round a heart, each in its own greens;
- bushes (tomato, pepper, strawberry): first true leaves on a stem; the pepper's broad and opposite; the strawberry low,
  three-lobed leaves on short stalks;
- shrubs (blueberry, cranberry, snowberry): a woody little stem with small paired leaves; the cranberry low and
  trailing, the snowberry with a first white bud;
- climbers (peas, beans, grapes): a short cane, the shoot reaching for it: a curling tendril (peas), heart leaves (beans),
  a woody vine and a lobed leaf (grapes);
- vines (cucumber, melon, squash, pumpkin): two broad leaves spreading low, a tendril; a first yellow bud on the squash
  and an orange one on the pumpkin;
- grasses (corn, wheat, Brussels sprouts): corn's three broad arching blades, wheat's thin tuft, the sprouts' upright
  stalk with broad leaves;
- tall flowers (sunflower, moonflower): a stalk with two pairs of leaves; the moonflower's twining, heart-leaved;
- trees (apple, winter pear, starfruit): a sapling, a thin trunk and a small crown: round, tall and narrow, flat and
  feathery;
- mushroom: two small button caps.
Hand-designed pixel plans (each pixel placed on purpose; nothing random). Writes young_<crop>.txt for every crop.
"""
from pathlib import Path

BASE = {"K": "#1e2418", "l": "#a8d870", "m": "#7ab84e", "n": "#4f8a3c", "d": "#2f5e2a", "s": "#3d6e2e"}
E = "................"


def rows(*body):
    """The frame: blank rows above, then the plant's rows ending on row 23 (the frame's last, left blank)."""
    body = list(body)
    return [E] * (23 - len(body)) + body + [E]


# ---------- the families' shapes ----------
# a young tuft of three leafy sprigs (the root crops); `o` `O` `D` the root's shoulder, light to dark
TUFT = rows(
    "........K.......",  # 13  the middle sprig's tip
    ".......KlK......",
    "...K...KmK...K..",  # 15  the side sprigs' tips
    "..KlK.KlmK..KlK.",
    "...KmK.KmK.KmnK.",  #     a leaflet on each side sprig
    "..KlmKKmnKKmnK..",
    "...KKnKKnKKnKK..",
    ".....KnKnKnK....",
    "......KnmnK.....",  # 20  the crown
    "......KoODK.....",  #     the shoulder at the soil
    ".......KKK......",
)
TUFT_PLAIN = TUFT[:21] + [".......KsK......", "........K.......", E]  # (the potato: just its stem)
# three straight blades (the bulbs), the bulb's shoulder `o O D`
BLADES = rows(
    "........K.......",  # 11  the middle blade's tip
    ".......KlK......",
    ".......KmK......",
    "....K..KmK..K...",  #     the side blades' tips, lower
    "...KlK.KmK.KlK..",  # 15
    "...KmK.KnK.KmK..",
    "....KmKKnKKnK...",
    "....KnKKnKKnK...",
    ".....KnKnKnK....",
    "......KnnnK.....",  # 20
    "......KoODK.....",
    ".......KKK......",
)
# the leek's: broader, flatter blades fanning out of a white shaft
LEEK = rows(
    "........KK......",  # 12
    ".......KlnK.....",
    "...KK..KmnK.KK..",
    "..KlmK.KmnK.KmnK",  # 15
    "...KmnKKmnKKmnK.",
    "....KmnKmnKmnK..",
    ".....KKmnnnKK...",
    "......KmnnnK....",
    "......KoOODK....",  # 20  the white shaft
    "......KoOODK....",
    ".......KKKK.....",
)
# two pairs of leaves round a heart (the rosettes), in the crop's own four greens `l m n d`
ROSETTE = rows(
    ".......KK.......",  # 17  the heart
    "....KK.KlK.KK...",
    "...KlmKKmKKlmK..",
    "...KmmnKnKmnnK..",  # 20
    "....KnddKddnK...",
    ".....KKKKKKK....",
)
# first true leaves on a stem (the bushes): the tomato's (one each side, alternate) and basil's are below
PEPPER = rows(
    ".......KKK......",  # 12  the top tuft
    "......KlmnK.....",
    ".......KdK......",
    "...KK..KsK..KK..",  # 15  a pair of broad, opposite leaves
    "..KlmKKKsKKKmnK.",
    "..KmmnnKsKnnndK.",
    "...KndKKsKKddK..",
    "....KK.KsK.KK...",
    ".......KsK......",  # 20
    ".......KsK......",
    "........K.......",
)
STRAWBERRY = rows(
    "......KKKK......",  # 16  the middle leaf, three-lobed
    ".....KlmlmK.....",
    "..KK.KmnmnK.KK..",
    ".KlmKKKnKKKlmK..",
    ".KmnnKKsKKmnnK..",  # 20  a leaf each side on short stalks
    "..KddKKsKKddK...",
    "...KK..K..KK....",
)
# a woody little stem with small paired leaves (the shrubs); `w W` the wood, light and dark
SHRUB = rows(
    "........K.......",  # 12
    ".......KlK......",
    "....KK.KwK.KK...",
    "...KlmKKwKKlmK..",  # 15
    "....KnKKwKKnK...",
    ".......KwKK.....",
    "...KK..KwKmK....",
    "..KlmKKKwKnK....",
    "...KnKKKwKK.....",  # 20
    ".......KWK......",
    "........K.......",
)
CRANBERRY = rows(
    ".......KKK......",  # 16  low and trailing: a small tuft on woody runners along the ground
    "......KlmnK.....",
    "..KK...KnK..KK..",
    ".KlmK..KwK.KlmK.",
    "..KnKKKKwKKKnK..",  # 20
    "...KwwwwwwwwK...",
    "....KKKKKKKK....",
)
SNOWBERRY = rows(
    ".......KK.......",  # 11  the first bud, white
    "......KbBK......",
    ".......KK.......",
    "....KK.KwK.KK...",
    "...KlmKKwKKlmK..",  # 15
    "....KnKKwKKnK...",
    ".....KK.KwKKK...",
    "...KKlmKKwKlmK..",
    "....KnKKKwKnK...",
    ".......KKwKK....",  # 20
    ".......KWK......",
    "........K.......",
)
# climbers: a thin cane `c` on the right (as the grown frames' stake), the shoot reaching for it
PEAS = rows(
    "............K...",  # 11  the cane's tip
    "...........KcK..",
    "...........KcK..",
    ".......KK..KcK..",
    "......KlmK.KcK..",  # 15  the shoot's top
    ".......KmKKKcK..",
    "....KK.KmKmKcK..",  #     a tendril curls onto the cane
    "...KlmKKnKKKcK..",
    "....KnnKnK.KcK..",
    ".....KKKsK.KcK..",  # 20
    ".......KsK.KcK..",
    "........K...K...",
)
BEANS = rows(
    "............K...",  # 11
    "...........KcK..",
    "...KKK.....KcK..",
    "..KlmmK.K..KcK..",  #     a heart leaf
    "..KmnnKKmK.KcK..",  # 15
    "...KnKKKmKKKcK..",
    "....K..KmKmKcK..",  #     twining to the cane
    "....KK.KnKKKcK..",
    "...KlmKKnK.KcK..",
    "....KnKKsK.KcK..",  # 20
    ".......KsK.KcK..",
    "........K...K...",
)
GRAPES = rows(
    "............K...",  # 11
    "...........KcK..",
    "..KK.KK....KcK..",  #     a lobed leaf
    ".KlmKlmK...KcK..",
    ".KmnnmnKK..KcK..",  # 15
    "..KnnndKwK.KcK..",
    "...KKKKKwKKKcK..",
    ".......KwKwKcK..",  #     a tendril to the cane
    ".......KwKKKcK..",
    ".......KwK.KcK..",  # 20
    ".......KwK.KcK..",
    "........K...K...",
)
# vines: two broad leaves spreading low, a tendril; `y Y` a first flower bud (squash, pumpkin), else leaf
VINE = rows(
    "..........K.....",  # 16  the tendril
    "..KK.....K.KK...",
    ".KlmK..KK.KlmK..",
    "KlmmnKKymKKmnnK.",
    "KmnnnKKYsKKnnndK",  # 20
    ".KnddKKKsKKKddK.",
    "..KKK..K.K.KKK..",
)
# grasses: corn's three broad arching blades; wheat's thin tuft; the sprouts' stalk with broad leaves
CORN = rows(
    "........K.......",  # 9
    ".......KlK......",
    ".......KmK......",
    "...K...KmK...K..",
    "..KlK..KmK..KnK.",
    "..KmK..KnK..KnK.",  # 14
    "...KmK.KnK.KnK..",
    "....KmKKnKKnK...",
    ".....KmKnKnK....",
    "....KlKKnKKmK...",
    "...KlK.KnK.KmK..",  # 19
    "....K.KnnnK..K..",
    "......KnsnK.....",
    ".......KKK......",
)
WHEAT = rows(
    ".....K....K.....",  # 13
    ".....KK..KK.....",
    "..K..KlKKlK..K..",  # 15
    "..KK.KlKKmK.KK..",
    "...KKKmKKmKKlK..",
    "...KlKmKKnKKmK..",
    "....KmKnKnKnK...",
    "....KnKnKnKnK...",  # 20
    ".....KKnnnKK....",
    "......KKKKK.....",
)
SPROUTS = rows(
    ".......KKK......",  # 10  the top leaves
    "......KlmnK.....",
    ".......KsK......",
    "..KKK..KsK..KKK.",
    ".KlmmKKKsKKKmnnK",
    ".KmnnnKKsKKnnndK",  # 15  broad leaves, cabbage-like
    "..KKKKKKsKKKKKK.",
    "...KlmKKsKKmnK..",
    "...KmnnKsKnndK..",
    "....KKKKsKKKK...",
    ".......KsK......",  # 20
    ".......KsK......",
    "........K.......",
)
# tall flowers: a stalk with two pairs of leaves (sunflower broad, moonflower heart-shaped and twining)
SUNFLOWER = rows(
    ".......KKK......",  # 9   the head, still a green bud
    "......KlmnK.....",
    ".......KKK......",
    ".......KsK......",
    "...KK..KsK..KK..",
    "..KlmKKKsKKKmnK.",  # 14
    "..KmnnnKsKnnndK.",
    "...KKKKKsKKKKK..",
    ".......KsK......",
    "...KK..KsK..KK..",
    "..KlmKKKsKKKmnK.",  # 19
    "...KndKKsKKdnK..",
    ".......KsK......",
    "........K.......",
)
MOONFLOWER = rows(
    ".........K......",  # 10  the twining tip
    "........KlK.....",
    ".......KmK......",
    ".......KsK......",
    "..KKK..KsK......",
    ".KlmmK.KsK......",  # 15  a heart leaf to the left
    ".KmnnKKKsK......",
    "..KnK..KsK.KKK..",
    "...K...KsKKmlmK.",  #     and one to the right, lower
    ".......KsKKnnmK.",
    ".......KsK.KnK..",  # 20
    ".......KsK..K...",
    "........K.......",
)
# trees: a sapling, the trunk `t T` (light, dark) and a small crown
APPLE = rows(
    "......KKKK......",  # 8   a round crown
    ".....KlmmnK.....",
    "....KlmmmnnK....",
    "....KmmnnnnK....",
    "....KmnnnndK....",
    ".....KnnddK.....",  # 13
    "......KKtK......",
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",  # 18
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",
    "........KK......",
)
WINTER_PEAR = rows(
    ".......KK.......",  # 7   a tall, narrow crown
    "......KlmK......",
    ".....KlmnnK.....",
    ".....KmmnnK.....",
    ".....KmnnnK.....",
    ".....KmnndK.....",  # 12
    "......KndK......",
    "......KKtK......",
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",  # 17
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",
    "........KK......",
)
STARFRUIT = rows(
    ".....K...K......",  # 9   a flat, feathery crown of leaflets
    "...KKlKKKlKK....",
    "..KlmKmKlmKlK...",
    "..KmnKnKmnKnnK..",
    "...KdKKnnKKdK...",
    "......KKtKK.....",  # 14
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",
    ".......KtTK.....",  # 19
    ".......KtTK.....",
    ".......KtTK.....",
    "........KK......",
)
# the mushroom: two small button caps, `r R` cap (light, dark), `w` stalk
MUSHROOM = rows(
    "........KKK.....",  # 17
    ".......KrrRK....",
    "...KKK.KRRRK....",
    "..KrrRK.KwK.....",  # 20
    "..KRRRK.KwK.....",
    "...KwK..KKK.....",
    "...KKK..........",
)

# ---------- the crops (crops.png's order), each its family's shape and colours ----------
def root(o, O, D, stem=None):
    pal = {**BASE, "o": o, "O": O, "D": D}
    if stem:
        pal["s"] = stem
    return TUFT, pal


TOMATO = rows(
    ".......KKK......",  # 11  the top tuft
    "......KlmnK.....",
    "......KmndK.KK..",  #     the right leaf's tip, reaching up
    ".......KdK.KlmK.",
    "..KK...KsKKmnnK.",  # 15  the left leaf's tip
    ".KlmK..KsKnddK..",  #     the right leaf meets the stem
    ".KmnnK.KsKKKK...",
    "..KnnddKsK......",  #     the left leaf meets the stem, lower down
    "...KKKKKsK......",
    ".......KsK......",  # 20
    ".......KsK......",
    "........K.......",
)
BASIL = rows(
    ".......KKK......",  # 13  the bud
    ".....KKKmKKK....",  #     the top pair, opening
    "....KlmKsKmnK...",  # 15
    ".....KKKsKKK....",
    "..KKK..KsK..KK..",  #     the lower pair's tips, angled up
    ".KlmmK.KsK.KlmK.",  #     cupped: lit along the top, dark underneath
    ".KmnnnKKsKKmnnK.",
    "..KddddKsKddddK.",  # 20  widest where they meet the stem
    "...KKKKKsKKKKK..",
    "........K.......",
)
WOOD = {"w": "#8a5e38", "W": "#6a4428"}
CANE = {"c": "#8a5e38"}
TRUNK = {"t": "#6a4428", "T": "#4a2e1a"}


def greens(l, m, n, d):
    return {**BASE, "l": l, "m": m, "n": n, "d": d}


CROPS = {
    "carrot": root("#f8a04a", "#e8782a", "#a8481a"),
    "radish": root("#f07090", "#d0385a", "#8a1a3a"),
    "lettuce": (ROSETTE, greens("#d8f4b0", "#a0dc6a", "#6eb43e", "#3e7a2a")),
    "peas": (PEAS, greens("#8ed45a", "#5aa83a", "#2e6a22", "#2e6a22") | CANE),
    "potato": (TUFT_PLAIN, BASE),
    "onion": (BLADES, {**BASE, "o": "#e8b868", "O": "#c88a3a", "D": "#8a5a22"}),
    "strawberry": (STRAWBERRY, BASE),
    "cabbage": (ROSETTE, greens("#e0f8e0", "#a8d8b0", "#7ab08a", "#4a7a5a")),
    "tomato": (TOMATO, BASE),
    "pepper": (PEPPER, BASE),
    "beans": (BEANS, greens("#7ab84a", "#4a8a2a", "#2a5a1a", "#2a5a1a") | CANE),
    "cucumber": (VINE, greens("#a8d880", "#6aac4a", "#3a7a2a", "#1e4a1a") | {"y": "#6aac4a", "Y": "#3a7a2a"}),
    "corn": (CORN, BASE),
    "sunflower": (SUNFLOWER, BASE),
    "blueberry": (SHRUB, BASE | WOOD),
    "melon": (VINE, greens("#c8f0a0", "#7ac85a", "#4a9a3a", "#2a5a2a") | {"y": "#7ac85a", "Y": "#4a9a3a"}),
    "beet": root("#c0386a", "#8a1a4a", "#4a0a2a"),
    "mushroom": (MUSHROOM, {"K": "#1e2418", "r": "#d0382a", "R": "#8a1a1a", "w": "#f0e8d8"}),
    "squash": (VINE, BASE | {"y": "#f8d050", "Y": "#e8a820"}),
    "sweet_potato": root("#d8785a", "#b04a3a", "#7a2a2a"),
    "cranberry": (CRANBERRY, BASE | WOOD),
    "pumpkin": (VINE, BASE | {"y": "#f8a83a", "Y": "#e8781a"}),
    "grapes": (GRAPES, BASE | WOOD | CANE),
    "apple": (APPLE, BASE | TRUNK),
    "turnip": root("#f0e8f0", "#c8a0d0", "#7a4a8a"),
    "kale": (ROSETTE, greens("#a0d0b8", "#5a9a7a", "#3a6a5a", "#1e4a3a")),
    "leek": (LEEK, {**BASE, "o": "#ffffff", "O": "#e8f0d0", "D": "#8ab85a"}),
    "parsnip": root("#f4e8c0", "#e0c890", "#a88a4a"),
    "garlic": (BLADES, {**BASE, "o": "#ffffff", "O": "#e0d8c8", "D": "#a89a8a"}),
    "snowberry": (SNOWBERRY, BASE | WOOD | {"b": "#f0f8ff", "B": "#d0dcf0"}),
    "sprouts": (SPROUTS, greens("#8ac86a", "#5a9a3a", "#2a5a1a", "#2a5a1a")),
    "winter_pear": (WINTER_PEAR, BASE | TRUNK),
    "wheat": (WHEAT, BASE),
    "basil": (BASIL, BASE),
    "starfruit": (STARFRUIT, BASE | TRUNK),
    "moonflower": (MOONFLOWER, BASE),
    "rainbow_carrot": root("#f8c040", "#e04a6a", "#6a2a8a"),
}


def write(name, grid, pal):
    assert len(grid) == 24 and all(len(r) == 16 for r in grid), (name, [len(r) for r in grid])
    used = {ch for r in grid for ch in r if ch != "."}
    assert used <= set(pal), (name, used - set(pal))
    pal = {k: v for k, v in pal.items() if k in used}
    lines = [f"# young_{name} (planned by hand: game/art-src/farm/plans/young_stage.py)", "SIZE 16 24"]
    lines += [f"{k}={v}" for k, v in pal.items()] + grid
    Path(__file__).with_name(f"young_{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))  # (LF everywhere)


if __name__ == "__main__":
    for name, (grid, pal) in CROPS.items():
        write(name, grid, pal)
    print("ok", len(CROPS))
