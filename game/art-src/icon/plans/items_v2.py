"""The old item icons redrawn to game/ART-STYLE.md (the owner, 2026-11-30: "A lot of the original items need their
sprites remade, for example the candies, pretty much everything the baker sells at the market, including gems"; "The
move icons also need new sprites"; "The eggs also need to be remade").

Each piece is typed here by hand as rows of letters, one letter a colour from the ramps the recipe files use (copied,
not re-run): one outline colour (#120c18) round the outside only, light from the top left, at least four shades a
part, small flecks. Same sizes and file names as before (web/game-art/icon/<id>.png 16 x 16, egg/<type>.png 32 x 32), so
no code changes. Writes <id>_v2.txt (SIZE, letter=#colour, rows) for the Aseprite drawing to match exactly.

Run from this folder: ../../../../.venv/Scripts/python items_v2.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = "#120c18"                                                            # ART-STYLE.md: the one outline


def ramp(letters, cols):
    return dict(zip(letters, cols.split()))


GOLD = "#5e3a0e #8a5c16 #b48420 #d8aa30 #f0cc4a #fce47c #fff6c0"           # props_more.py GOLD
CANVAS = "#4a3e4a #6e6270 #968a92 #bcb2b2 #dcd4cc #f2ece2 #fffaf2"         # village_props.py CANVAS
LILAC = "#24103a #3a1250 #66208a #9a3ec0 #c870e4 #ecb4fa #fbeaff"          # village_props.py FLOWER "p", a step each end
PLANK = "#2e1c14 #46291a #5e3a22 #7a4e2c #966636 #b28048 #cc9e62"           # props_more.py PLANK
HAY = "#2e1c10 #4a3016 #6a481c #8c6424 #ac802e #c69c3c #dcb652 #ecd074 #f8e8a2"  # props_more.py HAY
SHALLOW = "#0e2c48 #134060 #18587a #1f7290 #2a8ca2 #44a8b4 #72c6c6 #b4e6de #f0fff8"  # terrain.py SHALLOW
FIRE = "#3e1414 #5c1e18 #9a3e26 #cc6e40 #e09a34 #f8c868 #fff0b8 #fffbe8"     # farm_buildings.py LANTERN_GLOW, ROOF under it

PIECES = {}

# ---------------------------------------------------------------- Spark candy: a round boiled sweet with a bolt, in a
# twisted cellophane wrapper (GOLD; the wrapper CANVAS)
PIECES["food_spark"] = (dict(O=OUT, w="#fff6c0", **ramp("1234567", GOLD), **ramp("abcdef", CANVAS)), [
    "................",
    "................",
    "................",
    ".....OOOOOO.....",
    "O...O667554O...O",
    "OfOO67555w44OOdO",
    "OefO6555w443OdcO",
    "OdeO55wwww33OcbO",
    "OcdO544w3333OcbO",
    "OcOO44w33332OObO",
    "OO.O43333222O.OO",
    "....O332221O....",
    ".....OOOOOO.....",
    "................",
    "................",
    "................",
])

# ---------------------------------------------------------------- Rock sugar: a lump of sugar crystals on a stick
# (LILAC; the stick PLANK). Each crystal: its left face lit, its right face in shade, a pale ridge between.
PIECES["food_crystal"] = (dict(O=OUT, **ramp("1234567", LILAC), **ramp("ABCDEFG", PLANK)), [
    "......OO........",
    ".....O76O.......",
    ".....O764O..OO..",
    "....O6764O.O65O.",
    "....O66543O6543O",
    "..OOO65543O5543O",
    ".O76O55433O5432O",
    ".O665O5432O4432O",
    ".O6543O433O4321O",
    ".O55432O32O3321O",
    "..O4432OO2O321O.",
    "...O3322GE211O..",
    "....OO11FDOOO...",
    "......O.FDO.....",
    "........EDO.....",
    "........OO......",
])

# ---------------------------------------------------------------- Moon cake: a round pastry seen from above and the
# front: a pressed, scalloped rim and a raised crescent on top, its side in shade with the mould's ridges (HAY)
PIECES["food_cake"] = (dict(O=OUT, **ramp("123456789", HAY)), [
    "................",
    "................",
    "....OOOOOOOO....",
    "..OO87787787OO..",
    ".O876666666657O.",
    ".O766669966565O.",
    "O77666985666545O",
    "O76666985666454O",
    "O66666698566544O",
    "O76767676767654O",
    "O45445445445432O",
    "O34334334334322O",
    ".O322322322211O.",
    "..OO22121211OO..",
    "....OOOOOOOO....",
    "................",
])

# ---------------------------------------------------------------- Gem: a cut stone, a bright table and crown facets
# over the girdle, the pavilion running to a point; lit facets on the left (SHALLOW)
PIECES["gem"] = (dict(O=OUT, **ramp("abcdefghi", SHALLOW)), [
    "................",
    "................",
    "....OOOOOOOO....",
    "...OhiihhgfeO...",
    "..OhhiihhggedO..",
    ".OghhihhhgffedO.",
    "OgfggfggfeedccbO",
    "OeffgffeeddccbaO",
    ".OeffgfedcdcbaO.",
    "..OefgfedccbaO..",
    "...OefgedcbaO...",
    "....OegdcbaO....",
    ".....OfdcbO.....",
    "......OdbO......",
    ".......OO.......",
    "................",
])

# ---------------------------------------------------------------- Cinder (a move): a burning ember flying down to the
# right, its flame trailing up and left, white-hot at the front (FIRE)
PIECES["move/cinder"] = (dict(O=OUT, **ramp("12345678", FIRE)), [
    "................",
    ".OO.............",
    ".O7OO...........",
    "..O67OO.........",
    "..O567OO........",
    "...O4567OO......",
    "...O345678O.....",
    "....O3456OOOO...",
    "....O3456788OO..",
    ".....O34678876O.",
    ".....O24688765O.",
    "......O2477654O.",
    "......O2366543O.",
    ".......O233322O.",
    "........OOOOOO..",
    "................",
])


# ---------------------------------------------------------------- built from parts: each part's shape is typed by hand
# ('#' shaded by where it sits in the part, lit from the top left; a digit is that step of the part's ramp, fixed), drawn
# back to front; then one outline round the outside of the whole (ART-STYLE.md rules 3-5).
APPLE = "#3a0a14 #6a1420 #a01e24 #d0342e #f0604a #ffa088"                  # village_props.py APPLE
LEAF9 = "#0c1e22 #12322a #1a4a30 #246236 #317c3c #469644 #66b04e #92ca62 #c0e07c"  # props.py LEAF
GRASS = "#10262a #173a32 #1f5236 #2a6a3c #3a8443 #559d4b #7db756 #b0d36c"   # terrain.py GRASS
IRON = "#1a1a26 #2a2a38 #3e3e4e #565666 #727282 #9496a2 #bcbec6"            # props_more.py IRON
MINT = "#0e2a20 #12402a #1f6040 #2c8458 #52a874 #86d4a4 #c4f0d4"             # tavern_common GREEN, a step each end
GLASS = "#18587a #2a8ca2 #72c6c6 #b4e6de #f0fff8"                           # SHALLOW's pale end: glass
PEACH = "#7c2c1e #9a3e26 #b45430 #cc6e40 #e08e58 #f4b88a"                   # ROOF's light end and a step lighter


def built(parts, size=16):
    """parts: [(x0, y0, rows, ramp, base, spread)]. Returns (pal, rows) with letters per colour."""
    grid = [[None] * size for _ in range(size)]
    for x0, y0, rows, ramp_, base, spread in parts:
        cols = ramp_.split()
        cells = [(x0 + i, y0 + j, ch) for j, r in enumerate(rows) for i, ch in enumerate(r) if ch != "."]
        assert all(0 <= x < size and 0 <= y < size for x, y, _ in cells), (x0, y0, rows)
        xs = [c[0] for c in cells]; ys = [c[1] for c in cells]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        w, h = max(1, max(xs) - min(xs)) / 2, max(1, max(ys) - min(ys)) / 2
        for x, y, ch in cells:
            if ch.isdigit():
                k = int(ch)
            else:
                lit = -0.55 * (x - cx) / w - 0.75 * (y - cy) / h
                k = base + round(lit * spread)
                n = (x * 374761393 + y * 668265263 + len(rows) * 977) & 0xFFFFFFFF
                n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFF
                if n % 100 < 18:
                    k -= 1
                elif n % 100 < 30 and lit > 0:
                    k += 1
            grid[y][x] = cols[max(0, min(len(cols) - 1, k))]
    ring = [(x, y) for y in range(size) for x in range(size) if grid[y][x] is None and any(
        0 <= x + dx < size and 0 <= y + dy < size and grid[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in ring:
        grid[y][x] = OUT
    colours = sorted({c for r in grid for c in r if c})
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {letters[i]: c for i, c in enumerate(colours)}
    back = {c: l for l, c in pal.items()}
    return pal, ["".join(back[c] if c else "." for c in r) for r in grid]


# Berry: three red berries, the one behind darker, a stalk and a leaf (APPLE; LEAF; the stalk BARK's mid)
PIECES["food_berry"] = built([
    (6, 1, ["..34", ".34.", "33.."], LEAF9, 4, 1),                          # the stalk
    (9, 0, [".####", "#####", "####."], LEAF9, 6, 2),                        # the leaf
    (6, 3, [".###.", "#####", "#####", "#####", ".###."], APPLE, 2, 1.5),    # the berry behind
    (1, 6, [".#####.", "#######", "#######", "#######", "#######", ".#####.", "..###.."], APPLE, 3, 2),
    (7, 7, [".#####.", "#######", "#######", "#######", "#######", ".#####.", "..###.."], APPLE, 3, 2),
    (3, 7, ["5", "5"], APPLE, 5, 0), (9, 8, ["55", "5."], APPLE, 5, 0),     # the glints
])

# Fish: a fresh fish on its side, tail to the left, a fin on its back, a pale belly (SHALLOW; its eye IRON)
SH = SHALLOW
PIECES["food_fish"] = built([
    (0, 4, ["##....", "###...", ".###..", "..####", ".###..", "###...", "##...."], SH, 4, 1.5),   # the tail
    (6, 3, ["..###...", ".#######.", "", ], SH, 5, 1),                                        # the fin
    (4, 5, ["..#######..", ".##########", "############"[:11], "###########", ".##########", "..666666#..", "...#####..."], SH, 4, 2.2),
    (12, 7, ["0"], IRON, 0, 0), (12, 6, ["6"], IRON, 6, 0),                                      # the eye
    (8, 7, ["5", "4", "4"], SH, 4, 0),                                                           # the gill
])

# Leaf: a broad leaf, its midrib and veins paler, a short stalk (LEAF)
PIECES["food_leaf"] = built([
    (2, 1, ["......####", "....######", "...#######", "..########", ".#########", ".########.", "#########.", "########..",
            "#######...", "######....", "#####.....", ".##......."], LEAF9, 5, 2),
    (3, 3, ["." * (8 - j) + "7" for j in range(9)], LEAF9, 7, 0),                                  # the midrib
    (5, 4, ["7.", ".7"], LEAF9, 7, 0), (8, 6, ["7..", ".7."], LEAF9, 7, 0),
    (0, 12, ["4.", "34", ".3"], LEAF9, 3, 0),                                                    # the stalk
])

# Potion: a round flask, green brew in its lower half, a neck and a cork (GLASS; GRASS; PLANK)
PIECES["potion"] = built([
    (6, 0, ["####", "####"], PLANK, 4, 1.5),                                                     # the cork
    (6, 2, ["2##3", "2##3"], GLASS, 3, 1),                                                       # the neck
    (3, 4, ["..######..", ".########.", "##########", "##########"], GLASS, 3, 1.5),               # the glass, above
    (3, 8, ["##########", "##########", ".########.", "..######.."], GRASS, 5, 2),                 # the brew
    (4, 5, ["4", "4.", ".4"], GLASS, 4, 0), (5, 9, ["7", ".7"], GRASS, 7, 0),                     # the glints
])

# XP boost: a bold arrow pointing up, with a sparkle (MINT; the sparkle GOLD)
PIECES["xp_boost"] = built([
    (2, 1, ["....####....", "...######...", "..########..", ".##########.", "############", "....####....", "....####....",
            "....####....", "....####....", "....####....", "....####...."], MINT, 5, 1),
    (6, 2, ["6", "6", "5"], MINT, 6, 0), (6, 6, ["5", "5", "5", "4"], MINT, 5, 0),
    (12, 10, [".6.", "656", ".6."], GOLD, 5, 0),
])

# Incubator: a glass dome on an iron stand, a warm egg inside (IRON; GLASS; PEACH)
PIECES["incubator"] = built([
    (3, 1, ["...####...", ".########.", "##########", "##########", "##########", "##########", "##########"], GLASS, 2, 1.5),
    (6, 3, [".##.", "####", "####", "####", ".##."], PEACH, 3, 2),                                 # the egg
    (1, 8, ["##############", "##############", ".############.", ".###########.", "..##########.."], IRON, 3, 1.5),
    (4, 3, ["4", "4", ".3"], GLASS, 4, 0),                                                          # the glint on the glass
    (6, 10, ["5", ], PEACH, 5, 0), (9, 10, ["5"], PEACH, 5, 0), (3, 9, ["6666666666"], IRON, 6, 0),  # the lamp lights, the rim
])

# Plot key: an old gold key lying across, its bow a ring, two teeth (GOLD)
PIECES["key"] = built([
    (1, 2, [".####.", "######", "##..##", "##..##", "######", ".####."], GOLD, 4, 2),             # the bow (a ring)
    (7, 5, ["#########"], GOLD, 4, 1), (7, 6, ["#########"], GOLD, 2, 1),                         # the shaft
    (12, 7, ["##.#", "##.#", "#..."], GOLD, 2, 1),                                                 # the teeth
    (2, 3, ["6", "6"], GOLD, 6, 0), (8, 5, ["666"], GOLD, 6, 0),                                    # glints
])

# Mystery egg: a purple egg with a pale question mark (LILAC; the mark CANVAS's light end)
PIECES["egg_mystery"] = built([
    (3, 1, ["...####...", "..######..", ".########.", ".########.", "##########", "##########", "##########", "##########",
            "##########", ".########.", "..######.."], LILAC, 3, 2.2),
    (5, 3, [".6655.", "65..55", "....55", "...55.", "..55..", "..54..", "......", "..55.."], GOLD, 5, 0),  # the mark, bold
])


# ---------------------------------------------------------------- batch 2: gems, money and rewards
PINK = "#4a1030 #7a2448 #a8406a #d06e8e #f0a2b6 #ffd2dc"                   # village_props.py FLOWER "r" softened: a shell
CLOTH = "#1a0410 #300818 #4c0c1e #6c1424 #8c1c2a #ac2a30 #c8443a #de6a50"   # props_more.py CLOTH
PAPER = "#5e5446 #847a6c #aca08c #d0c6ae #ece4cc #fcf8ea"                  # village_props.py PAPER, a step darker

# Coin: a gold coin, its rim catching the light, a raised star in the middle (GOLD)
PIECES["coin"] = built([
    (2, 2, ["...######...", ".##########.", ".##########.", "############", "############", "############", "############",
            "############", ".##########.", ".##########.", "...######..."], GOLD, 4, 2.2),
    (5, 5, ["...2...", "..222..", "2222222", ".22222.", "..222..", ".22.22."], GOLD, 2, 0),             # the star, pressed in
    (5, 5, ["...6...", "..6....", "666...."], GOLD, 6, 0),                                            # its lit edge
    (7, 10, ["22"], GOLD, 2, 0), (11, 7, ["2", "2"], GOLD, 2, 0),                                  # its shade
    (4, 3, ["66"], GOLD, 6, 0), (3, 5, ["6", "6"], GOLD, 6, 0),                                   # the rim's light
])

# Glow: a glowing orb of light, bright at its heart, with four sparks round it (SHALLOW; GOLD's palest)
PIECES["glow"] = built([
    (3, 3, ["...####...", ".########.", ".########.", "##########", "##########", "##########", "##########",
            ".########.", ".########.", "...####..."], SHALLOW, 5, 2),
    (6, 6, ["88", "87"], SHALLOW, 8, 0),
    (1, 1, ["6"], GOLD, 6, 0), (14, 2, ["6"], GOLD, 6, 0), (0, 13, ["5"], GOLD, 5, 0), (14, 14, ["6"], GOLD, 6, 0),
])

# Stardust: one big four-point star and two small ones (GOLD; the small ones PINK)
PIECES["stardust"] = built([
    (2, 1, ["....#....", "....#....", "...###...", "..#####..", "#########", "..#####..", "...###...", "....#....", "....#...."], GOLD, 5, 1.6),
    (6, 4, ["6"], GOLD, 6, 0),
    (11, 10, [".#.", "###", ".#."], PINK, 4, 1), (2, 12, ["#"], PINK, 5, 0), (13, 2, ["#"], GOLD, 6, 0),
])

# Pearl: a pale pearl in an open pink shell (PINK; the pearl CANVAS's light end)
PIECES["pearl"] = built([
    (1, 2, ["..##########..", ".############.", "##############", "##############", ".############."], PINK, 3, 1.5),   # the lid
    (1, 9, ["##############", "##############", ".############.", "..##########..", "....######...."], PINK, 3, 1.8),  # the base
    (5, 4, [".####.", "######", "######", ".####."], CANVAS, 5, 1.5),                                                   # the pearl
    (6, 5, ["6"], CANVAS, 6, 0), (3, 3, ["5555"], PINK, 5, 0), (3, 10, ["5", "5"], PINK, 5, 0),
])

# Ticket: a gold ticket, notched at each end, a dashed tear line and a star (GOLD; the star CLOTH)
PIECES["ticket"] = built([
    (1, 4, ["##############", "##############", ".############.", ".############.", "##############", "##############"], GOLD, 4, 1.4),
    (10, 4, ["2", ".", "2", ".", "2", "."], GOLD, 2, 0),                                                              # the tear line
    (4, 5, [".5.", "565", ".5."], CLOTH, 6, 0),                                                                       # the star
])

# Gift: a red box tied with a gold ribbon and bow (CLOTH; GOLD)
PIECES["gift"] = built([
    (1, 6, ["##############", "##############", "##############", "##############", "##############", "##############",
            "##############", "##############"], CLOTH, 5, 1.6),
    (1, 6, ["44444444444444"], CLOTH, 7, 0),
    (7, 6, ["##", "##", "##", "##", "##", "##", "##", "##"], GOLD, 4, 1),                                             # the ribbon
    (3, 2, ["##...##", "###.###", ".#####.", "..###.."], GOLD, 5, 1.2),                                                # the bow
])

# Streak shield: an iron-rimmed shield, a flame on its face (IRON; SHALLOW; FIRE)
PIECES["streak_shield"] = built([
    (2, 1, ["############", "############", "############", "############", "############", "############", ".##########.",
            ".##########.", "..########..", "...######...", "....####....", ".....##....."], IRON, 4, 1.4),
    (3, 2, ["##########", "##########", "##########", "##########", "##########", ".########.", ".########.", "..######..",
            "...####...", "....##...."], SHALLOW, 4, 1.8),
    (6, 3, ["..#.", ".##.", ".###", "####", "####", ".##."], FIRE, 5, 1.5),
    (7, 6, ["6", "7"], FIRE, 7, 0),
])

# Freeze: a block of ice, its lit top face and shaded side, a frost glint (GLASS; CANVAS's white)
PIECES["freeze"] = built([
    (3, 2, ["...########", "..#########", ".##########", "###########"], GLASS, 3, 0.8),                                # the top face
    (3, 6, ["########", "########", "########", "########", "########", "########", "########"], GLASS, 2, 1),          # the front
    (11, 3, ["...", "#..", "##.", "###", "###", "###", "###", "###", "##.", "#.."], GLASS, 1, 0.6),                     # the side
    (4, 7, ["4", "4.", ".4"], GLASS, 4, 0), (8, 3, ["6"], CANVAS, 6, 0),
])

# Luck: a four-leaf clover on a short stem (LEAF)
PIECES["luck"] = built([
    (2, 1, [".###", "####", "####", ".###"], LEAF9, 7, 1.5), (9, 1, ["###.", "####", "####", "###."], LEAF9, 6, 1.5),
    (2, 7, [".###", "####", "####", ".###"], LEAF9, 6, 1.5), (9, 7, ["###.", "####", "####", "###."], LEAF9, 5, 1.5),
    (6, 5, ["####", "####"], LEAF9, 4, 0.8),
    (7, 11, ["3.", "3.", ".3", ".3"], LEAF9, 3, 0),
    (3, 2, ["8"], LEAF9, 8, 0), (10, 2, ["7"], LEAF9, 7, 0),
])


# ---------------------------------------------------------------- batch 4: the battle moves (icon/move/<id>.png) and the four
# kinds (icon/move_<kind>.png), each in its element's or kind's colours: fire FIRE, plants LEAF, stone ROCK, spark GOLD,
# water SHALLOW, dusk DUSKV, the rest CANVAS, IRON, MINT, APPLE, PINK, LILAC
ROCK = "#16111e #241c2c #342a3c #463a4e #5a4c60 #706070 #8a7a86 #a8989e #c8b8b4"   # terrain.py ROCK
DUSKV = "#140a26 #24103a #3a1250 #4e1c68 #66208a #7e3aa0 #9a5ab8 #b884d0"        # the dusk egg's ramp
STORM = "#2a2436 #433c4e #605868 #847a86 #aaa0a4 #d0c8c4"                       # terrain.py STONE: a storm cloud
M = {}
M["tackle"] = [(1, 1, [".....#....", "...#.#.#..", "....###...", ".#######..", "....###...", "...#.#.#..", ".....#...."], GOLD, 5, 1.2),
               (8, 7, ["...####", "..######", ".#######", "########", ".######.", "..####.."], CANVAS, 4, 1.6)]
M["guard"] = [(2, 1, ["############", "############", "############", "############", ".##########.", ".##########.", "..########..",
                      "...######...", "....####....", ".....##....."], IRON, 4, 1.4),
              (4, 3, ["########", "########", "########", ".######.", "..####..", "...##..."], SHALLOW, 4, 1.8)]
M["wildfire"] = [(1, 2, ["....#.....#...", "...##....##...", "..###...###..#", ".####..####.##", ".#####.######.", "##############",
                         "##############", "##############", ".############.", "..##########.."], FIRE, 4, 2),
                 (4, 8, [".##..##.", "###.####", "########", ".######."], FIRE, 6, 0.8)]
M["vine"] = [(1, 1, ["..........###", ".........###.", "........##...", ".......##....", "......##.....", ".....##......", "....##.......",
                     "...##........", "..##.........", ".##..........", "##..........."], LEAF9, 5, 1),
             (9, 5, ["###.", "####", ".##."], LEAF9, 7, 1), (2, 4, [".###", "####", ".##."], LEAF9, 6, 1),
             (6, 10, ["###.", "####", ".##."], LEAF9, 6, 1)]
M["overgrowth"] = [(1, 4, ["..#....#....#..", ".###..###..###.", ".###..###..###.", "#####.###.#####", "###############", "###############",
                           ".#############.", "..###########.."], LEAF9, 5, 1.6),
                   (5, 1, [".#.", "###", ".#."], APPLE, 4, 1), (11, 2, [".#.", "###", ".#."], APPLE, 4, 1)]
M["pebble"] = [(1, 7, [".###.", "#####", "#####", ".###."], ROCK, 5, 1.5), (7, 3, [".##.", "####", ".##."], ROCK, 6, 1.5),
               (10, 9, [".###.", "#####", "#####", "#####", ".###."], ROCK, 5, 1.6), (12, 1, ["##", "##"], ROCK, 6, 1)]
M["rockslide"] = [(1, 1, ["..####..", ".######.", "########", "########", ".######.", "..####.."], ROCK, 5, 1.6),
                  (6, 6, ["..#####..", ".#######.", "#########", "#########", "#########", ".#######.", "..#####.."], ROCK, 4, 1.8),
                  (11, 2, [".##.", "####", ".##."], ROCK, 6, 1)]
M["zap"] = [(3, 0, ["......####", ".....####.", "....####..", "...####...", "..########", "...#####..", ".....###..", "....###...",
                    "...###....", "..###.....", ".###......", "##........"], GOLD, 5, 1.5)]
M["thunderclap"] = [(1, 1, ["...####.....", ".########...", "############", "############", ".##########."], STORM, 3, 1.6),
                    (5, 6, ["..###", ".###.", "#####", "..##.", ".##..", "##...", "#...."], GOLD, 5, 1.2),
                    (11, 8, [".#", "#.", "#."], GOLD, 5, 0)]
M["splash"] = [(4, 0, ["...##...", "..####..", ".######.", ".######.", "########", "########", "########", ".######.", "..####.."], SHALLOW, 5, 2),
               (0, 10, ["#..............#", "##...........###", ".###...##..####.", "..############.."], SHALLOW, 6, 1),
               (6, 2, ["8", "7"], SHALLOW, 8, 0)]
M["riptide"] = [(1, 2, ["......#####...", "....########..", "...##########.", "..####....####", ".####......###", ".###....##..##", "####...####...",
                        "####..######..", "##############", "##############", ".############."], SHALLOW, 5, 1.8),
                (8, 3, ["88", "..8"], SHALLOW, 8, 0)]
M["shade"] = [(2, 1, ["...######...", ".##########.", "############", "############", "############", "############",
                      "############", "############", "#.##.##.##.#", "#..#..#..#.."], DUSKV, 3, 1.8),
              (4, 5, ["7.7", "..."], DUSKV, 7, 0), (8, 5, ["7.7"], APPLE, 5, 0)]
M["nightfall"] = [(2, 1, ["..####..", ".####...", "####....", "####....", "####....", "#####...", ".######.", "..######",
                          "...####."], GOLD, 5, 1.5),
                  (10, 2, ["#"], GOLD, 6, 0), (13, 6, ["#"], GOLD, 5, 0), (9, 11, ["#"], GOLD, 6, 0),
                  (0, 12, ["################", ".##############."], DUSKV, 4, 1.2)]
M["bounce_back"] = [(2, 5, ["...######...", ".##########.", "############", "############", "############", ".##########."], MINT, 4, 1.6),
                    (5, 0, ["..##..", ".####.", "######", "..##..", "..##.."], MINT, 6, 0.8),
                    (2, 12, ["############"], MINT, 2, 0)]
M["focus"] = [(1, 1, ["....######....", "..##########..", ".############.", ".####....####.", "####......####", "###...##...###",
                      "###..####..###", "###..####..###", "###...##...###", "####......####", ".####....####.", ".############.",
                      "..##########..", "....######...."], SHALLOW, 5, 1.6), (6, 6, ["88", "87"], SHALLOW, 8, 0)]
M["charge"] = [(0, 4, ["######........", "....#####.....", "######..####..", "...............", "#####..#####...", "....#####....."], CANVAS, 4, 1),
               (8, 3, ["####....", "######..", "########", "########", "######..", "####...."], CLOTH, 5, 1.5)]
M["tailwind"] = [(0, 1, ["..........##..", "##########.#..", "##########..#.", "...........#.#", "..........##..", "..............",
                         "..#########...", "..#########...", "..............", "....##########", "....##########", "..............",
                         ".#######......", ".#######......"], MINT, 5, 0.8)]
M["night_strike"] = [(1, 1, ["##...##...##..", ".##...##...##.", "..##...##...##", "..##...##...##", "...##...##...#", "...##...##...#",
                             "....##...##...", "....##...##...", ".....##...##..", ".....##...##..", "......#....#..", "......#....#.."],
                      PINK, 3, 1.4), (0, 0, ["#"], DUSKV, 6, 0)]
M["dawn_ray"] = [(0, 9, ["..###..", ".#####.", "#######", "#######", "#######", "#######"], GOLD, 5, 1.4),
                 (2, 0, ["##", "##", "##", "##", "##", "##", ".."], GOLD, 5, 0.8),
                 (6, 3, [".......##", ".....##..", "...##....", ".##......", "##......."], GOLD, 4, 0.8),
                 (8, 11, ["#######", "#######"], GOLD, 5, 0.8)]
M["steady_heart"] = [(1, 2, [".###...###.", "#####.#####", "###########", "###########", ".#########.", "..#######..", "...#####...",
                             "....###....", ".....#....."], APPLE, 4, 1.6),
                     (2, 3, ["55", "5."], APPLE, 5, 0), (0, 13, ["....##..........", "##.#..#.#######.", "...#..##........"], MINT, 5, 0)]
M["second_wind"] = [(0, 2, ["..........##..", "##########.#..", "##########..#.", "...........#.#", "..........##..", "..............",
                            "..#########...", "..#########...", "..............", "....######....", "....######...."], MINT, 5, 0.8),
                    (10, 9, [".##.", "####", "####", ".##."], APPLE, 5, 0), (11, 10, ["6"], APPLE, 5, 0)]
M["perfect_form"] = [(1, 1, ["....######....", "..##########..", ".############.", "##############", "##############", "##############",
                             "##############", "##############", "##############", ".############.", "..##########..", "....######...."],
                      GOLD, 3, 1.6),
                     (4, 3, ["...##...", "...##...", "########", ".######.", "..####..", ".##..##."], GOLD, 6, 0)]
M["resonance"] = [(0, 0, ["....########....", "..##........##..", ".#....####....#.", "#...##....##...#", "#..#...##...#..#", "#.#...####...#.#",
                          "#.#..######..#.#", "#.#..######..#.#", "#.#...####...#.#", "#..#...##...#..#", "#...##....##...#",
                          ".#....####....#.", "..##........##..", "....########...."], PINK, 4, 1.4)]
M["insight"] = [(1, 4, ["....######....", "..##########..", ".############.", "##############", "##############", ".############.",
                        "..##########..", "....######...."], CANVAS, 5, 1),
                (5, 5, ["..##..", ".####.", "######", "######", ".####.", "..##.."], LILAC, 3, 1.4),
                (7, 7, ["00", "00"], LILAC, 0, 0), (7, 6, ["6"], LILAC, 6, 0)]
M["hoard"] = [(1, 6, ["######", "######", "######", "######", "######", "######", "######", "######"], GOLD, 4, 1.2),
              (1, 7, ["222222", "......", "222222", "......", "222222", "......", "222222"], GOLD, 2, 0),
              (8, 2, ["######", "######", "######", "######", "######", "######", "######", "######", "######", "######", "######", "######"], GOLD, 5, 1.2),
              (8, 3, ["333333", "......", "333333", "......", "333333", "......", "333333", "......", "333333", "......", "333333"], GOLD, 3, 0),
              (1, 6, ["666666"], GOLD, 6, 0), (8, 2, ["666666"], GOLD, 6, 0)]
M["move_attack"] = [(1, 1, ["##...##...##..", ".##...##...##.", "..##...##...##", "..##...##...##", "...##...##...#", "...##...##...#",
                            "....##...##...", "....##...##...", ".....##...##..", ".....##...##..", "......#....#..", "......#....#.."],
                     CLOTH, 6, 1.2)]
M["move_guard"] = M["guard"]
M["move_boost"] = [(2, 1, [".....##.....", "....####....", "...######...", "..###..###..", ".###....###.", "###......###",
                           ".....##.....", "....####....", "...######...", "..###..###..", ".###....###.", "###......###"], GOLD, 5, 1.4)]
M["move_heal"] = [(2, 2, ["....####....", "....####....", "....####....", "....####....", "############", "############",
                          "############", "############", "....####....", "....####....", "....####....", "....####...."], MINT, 4, 1.6),
                  (6, 3, ["6", "6", "6"], MINT, 6, 0)]
# the two new own-element moves (the battle chat, 2026-12-01; data.js MOVES): neutral colours like Tackle and Charge
BALL = [".####.", "######", "######", "######", ".####."]                       # the creature, as in Tackle
M["leap"] = [(1, 13, ["##", "##"], CANVAS, 5, 1), (2, 9, ["##", "##"], CANVAS, 5, 1), (4, 5, ["##", "##"], CANVAS, 5, 1),  # the arc
             (7, 1, BALL, CANVAS, 4, 1.6),                                         # at the top of the jump
             (8, 8, ["...#...", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "...#..."], GOLD, 5, 1.2)]  # landing
M["sky_orb"] = [(1, 1, BALL, CANVAS, 4, 1.6), (3, 8, ["##", "##"], CANVAS, 5, 1), (3, 12, ["##", "##"], CANVAS, 4, 1),  # hopped up
                (8, 2, ["##"], LILAC, 6, 0), (11, 3, ["##"], LILAC, 5, 0),        # thrown from the top...
                (9, 7, [".####.", "######", "######", "######", "######", ".####."], LILAC, 4, 1.8), (10, 8, ["6"], LILAC, 6, 0)]  # the orb
for _id, _parts in M.items():
    PIECES[_id if _id.startswith("move_") else f"move/{_id}"] = built(_parts)


# ---------------------------------------------------------------- the eggs (32 x 32): the old eggs' exact outline, so a
# hat (socket 16, 7), a back item (socket 9, 22) and the crack overlays still sit right (render.js dressEgg). The shell
# is shaded as a ball lit from the top left in its element's ramp, with flecks (ART-STYLE.md rule 3); the marks on it are
# placed by hand below, each in three or four shades, one step darker on the shaded right.
EGG_ROWS = [  # the old egg's silhouette (egg/<type>.png 2026-10-10), every egg the same
    "", "", "", "",
    "................#...............",
    ".............#######............",
    "............#########...........",
    "...........###########..........",
    "..........#############.........",
    ".........###############........",
    ".........###############........",
    "........#################.......",
    "........#################.......",
    "........#################.......",
    ".......###################......",
    ".......###################......",
    ".......###################......",
    "......#####################.....",
    "......#####################.....",
    "......#####################.....",
    "......#####################.....",
    "......#####################.....",
    "......#####################.....",
    ".......###################......",
    ".......###################......",
    ".......###################......",
    "........#################.......",
    "........#################.......",
    ".........###############........",
    "..........#############.........",
    "...........###########..........",
    ".............#######............",
]
ROOF = "#260c10 #3e1414 #5c1e18 #7c2c1e #9a3e26 #b45430 #cc6e40 #e08e58"     # props_more.py ROOF
EGGS = {  # shell ramp (darkest first), the marks' ramp, and the marks: (x, y, row) with 1-4 = the marks' ramp, lightest 4
    "ember": (ROOF, "#9a3e26 #cc6e40 #e09a34 #f8c868 #fff0b8", [
        # three flames rising from the band, the middle one tallest
        (16, 10, "1"), (15, 11, "121"), (15, 12, "1321"), (11, 13, "1"), (15, 13, "13321"),
        (10, 14, "121"), (14, 14, "133321"), (22, 14, "1"), (10, 15, "1321"), (14, 15, "1344321"), (21, 15, "121"),
        (9, 16, "13321"), (14, 16, "1344321"), (21, 16, "1321"), (9, 17, "133421"), (15, 17, "134431"), (20, 17, "13321"),
        (9, 18, "1344321"), (16, 18, "13431"), (20, 18, "133321"), (10, 19, "1344321344321"), (10, 20, "13443213443211"),
        (11, 21, "2343223432231"), (12, 22, "1221111222"),
        # the band of embers round the egg
        (6, 23, "0000000000000000000000"), (7, 24, "0200020002000200020"), (7, 25, "0000000000000000000"),
    ]),
    "tide": ("#0e2c48 #134060 #18587a #1f7290 #2a8ca2 #44a8b4 #72c6c6 #b4e6de", "#2a8ca2 #72c6c6 #b4e6de #f0fff8", [
        # three lines of waves, each a pale crest over its trough, the middle one set off by two
        (6, 10, "..343....343....343.."), (6, 11, ".3...4..3...4..3...4."), (6, 12, "3.....33.....33.....3"),
        (6, 16, "....343....343....343"), (6, 17, "...3...4..3...4..3..."), (6, 18, "..3.....33.....33...."),
        (6, 22, "..343....343....343.."), (6, 23, ".3...4..3...4..3...4."), (6, 24, "3.....33.....33.....3"),
    ]),
    "grove": ("#10262a #173a32 #1f5236 #2a6a3c #3a8443 #559d4b #7db756 #b0d36c", "#1a4a30 #b0d36c #d4ec8c #f2fac8", [
        # leaves on a curling vine: each leaf lit on its upper left, its midrib a step darker
        (16, 7, "1"), (15, 8, "1"), (15, 9, "1"), (16, 10, "1"), (17, 11, "1"), (17, 12, "1"), (16, 13, "1"), (15, 14, "1"),
        (14, 15, "1"), (14, 16, "1"), (15, 17, "1"), (16, 18, "1"), (17, 19, "1"), (17, 20, "1"), (16, 21, "1"), (15, 22, "1"),
        (11, 9, ".44"), (10, 10, "4432"), (10, 11, "4321"), (11, 12, "21"),
        (19, 11, "44."), (19, 12, "4432"), (20, 13, "3321"), (21, 14, "21"),
        (9, 16, ".44"), (8, 17, "4432"), (9, 18, "4321"), (10, 19, "21"),
        (19, 19, "44."), (19, 20, "4432"), (20, 21, "3321"), (21, 22, "21"),
        (11, 23, ".44"), (10, 24, "4432"), (11, 25, "321"),
    ]),
    "spark": ("#24161e #3a2228 #52302c #6c4232 #88583c #a4724a #bf8f5e #d8ae7a", "#b48420 #f0cc4a #fce47c #fff6c0", [
        # a bold bolt from the crown down, two bends, and sparks round it
        (17, 7, "34"), (16, 8, "344"), (15, 9, "344"), (14, 10, "344"), (13, 11, "344"), (12, 12, "34444443"), (13, 13, "3444443"),
        (16, 14, "344"), (15, 15, "344"), (14, 16, "344"), (13, 17, "3444443"), (12, 18, "3444443"), (15, 19, "344"),
        (14, 20, "344"), (13, 21, "343"), (13, 22, "32"), (13, 23, "2"),
        (9, 10, "2"), (22, 13, "3"), (21, 14, "2"), (9, 21, "2"), (10, 22, "3"), (22, 23, "2"),
    ]),
    "stone": ("#16111e #241c2c #342a3c #463a4e #5a4c60 #706070 #8a7a86 #a8989e", "#1f7290 #44a8b4 #72c6c6 #b4e6de", [
        # a glowing rune, a diamond round a point, and two carved strokes
        (12, 11, "....3...."), (12, 12, "...3.3..."), (12, 13, "..3...3.."), (12, 14, ".3..4..3."), (12, 15, "3..444..3"),
        (12, 16, ".3..4..3."), (12, 17, "..3...3.."), (12, 18, "...3.3..."), (12, 19, "....3...."),
        (9, 23, "1222"), (19, 7, "122"), (20, 24, "221"), (8, 13, "1"), (8, 14, "2"),
    ]),
    "dusk": ("#140a26 #24103a #3a1250 #4e1c68 #66208a #7e3aa0 #9a5ab8 #b884d0", "#9a5ab8 #c870e4 #fce47c #fff6c0", [
        # a crescent moon and stars, one of them twinkling
        (18, 9, "..34"), (18, 10, ".34."), (18, 11, "34.."), (18, 12, "34.."), (18, 13, "34.."), (18, 14, ".34."), (18, 15, "..34"),
        (10, 12, "4"), (11, 21, "3"), (21, 21, "4"), (15, 26, "2"), (9, 17, "2"), (23, 17, "2"), (14, 8, "2"),
        (12, 15, ".3."), (12, 16, "343"), (12, 17, ".3."),
        (17, 23, "2"), (19, 25, "2"),
    ]),
}

# The cracks laid over an egg as it nears hatching (egg/crack_<n>.png, 32 x 32, the same paths as before): each crack a
# dark line with its far wall catching the light; the last lets the warm light of what is inside out.
CRACK_PAL = {"O": OUT, "w": "#f2ece2", "g": "#f8c868", "G": "#fff0b8"}
CRACK_ROWS = {  # from (8, 6), 18 wide
    1: ["..................", "..................", ".....Ow...........", "......Ow..........", ".......Ow.........", ".......Ow.........",
        "........Ow........", ".......Ow.........", ".......Ow.........", "......Ow.........."],
    2: ["..................", "..................", ".....Ow...........", "......Ow..........", ".......Ow.........", ".......Ow.OOO.....",
        "........OOwww.O...", ".......Ow.....Ow..", ".......Ow......Ow.", "......Ow..........", ".......Ow.........",
        "........OOw.......", "..........Ow......"],
    3: ["..................", "..................", ".....Og...........", "......OG..........", ".......Og.........", ".......Og.OOO.....",
        "........OOOgg.O...", ".......OGO....Ow..", ".......OgO.....Ow.", "......OgO.........", "....OO.OgO........",
        "..OOww..OOOO......", "..Ow.......OOO....", "...Ow....OG..OOO..", "...Ow....Og...wO..", "...w....Og.....Ow.",
        "........Og.....Ow.", ".........Og.......", "..........Og......", "...........Ow....."],
}
for _n, _rows in CRACK_ROWS.items():
    _full = ["." * 32 for _ in range(32)]
    for _j, _r in enumerate(_rows):
        _full[6 + _j] = "." * 8 + _r + "." * (32 - 8 - len(_r))
    PIECES[f"crack_{_n}"] = (CRACK_PAL, _full)


def egg(kind):
    shell, marks, placed = EGGS[kind]
    S, M = shell.split(), ["#000000"] + marks.split()      # (M[0] is the band: the shell's darkest but one, below)
    inside = {(x, y) for y, r in enumerate(EGG_ROWS) for x, c in enumerate(r) if c == "#"}
    rows = [["."] * 32 for _ in range(32)]
    mark = {}
    for x0, y0, s in placed:
        for i, ch in enumerate(s):
            if ch != ".":
                mark[(x0 + i, y0)] = ch
    pal = {"O": OUT}
    for x, y in inside:
        if any((x + dx, y + dy) not in inside for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            rows[y][x] = "O"
            continue
        # the ball's light: up and to the left is lit, the lower right in shade, a rim of reflected light low right
        nx, ny = (x - 16.5) / 10.5, (y - 18.5) / 13.5
        lit = -0.62 * nx - 0.7 * ny + 0.35 * max(0.0, 1 - nx * nx - ny * ny) ** 0.5
        step = 3 + round(lit * 2.6)
        n = (x * 374761393 + y * 668265263 + len(kind) * 1013) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFF
        if n % 100 < 20:
            step -= 1                                         # flecks: a fifth one shade darker
        elif n % 100 < 34 and lit > -0.2:
            step += 1                                         # and about a seventh lighter, on the lit side
        if (x, y) in mark:
            m = mark[(x, y)]
            if m == "0":
                step = max(0, min(len(S) - 1, step - 2))
                rows[y][x] = "s%d" % step
                continue
            k = int(m) - (1 if nx > 0.35 else 0)              # the marks one step darker on the shaded right
            rows[y][x] = "m%d" % max(1, k)
            continue
        if (x, y) == (16, 5) or (x, y) == (15, 6):
            step += 1                                         # the crown's glint
        rows[y][x] = "s%d" % max(0, min(len(S) - 1, step))
    letters = {}
    for i, c in enumerate(S):
        letters["s%d" % i] = "ABCDEFGHIJ"[i]
        pal["ABCDEFGHIJ"[i]] = c
    for i, c in enumerate(M[1:], 1):
        letters["m%d" % i] = "abcdefg"[i - 1]
        pal["abcdefg"[i - 1]] = c
    out = ["".join(letters.get(c, c) for c in r) for r in rows]
    return pal, out


for _kind in EGGS:
    PIECES[f"egg_{_kind}"] = egg(_kind)


def write(name, pal, rows):
    w, h = len(rows[0]), len(rows)
    assert all(len(r) == w for r in rows), (name, [len(r) for r in rows])
    used = sorted({c for r in rows for c in r if c != "."})
    missing = [c for c in used if c not in pal]
    assert not missing, (name, missing)
    head = [f"# {name}_v2 (planned by hand in game/art-src/icon/plans/items_v2.py)", f"SIZE {w} {h}"]
    head += [f"{c}={pal[c]}" for c in used]
    (HERE / f"{name.replace('/', '_')}_v2.txt").write_text("\n".join(head + rows) + "\n", encoding="utf-8", newline="\n")
    print(name, w, h, len(used), "colours")


if __name__ == "__main__":
    for n, (pal, rows) in PIECES.items():
        write(n, pal, rows)
