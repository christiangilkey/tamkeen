"""Adventure items beyond the 16 Commons (game/adventure-items-art-brief.md sections 1-5), drawn by the asset chat
to game/ART-STYLE.md so they sit beside the Commons as one set.

Same method as ../items_v2.py: each 16 x 16 icon is typed by hand as a part map (one letter a part) and shaded by
foes_v2.frame() (a part's Resurrect 64 ramp lit from the top left, the one #2e222f outline round the outside; the soft
letters ~ ^ % & get no outline). The 32 x 32 card drawing is the same map through Scale2x, worked out again at 32 px,
plus a few touches. Writes plans/item_<id>[_big].txt, which the Aseprite drawing (through the MCP) must match pixel for
pixel.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/items/items_more_v2.py [preview.png] [id ...]
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import foes_v2  # noqa: E402
import items_v2  # noqa: E402
from foes_v2 import frame, write_plan  # noqa: E402
from items_v2 import (big, NOFLECK, PEBBLE, CORD, LEATHER, STRAW, LEAF, CREAM, CLOTH, PARCH, IRON,  # noqa: E402,F401
                      BRASS, CORK, PAPER, INK)

MORE = {}
WOOD = "45293f 7a3045 9e4539 cd683d e6904e"
CANVAS = "45293f 694f62 966c6c ab947a"
COPPER = "6e2727 9e4539 cd683d f57d4a fbb954"
CRYSTAL = "4d65b4 4d9be6 8fd3ff ffffff"
FLAMEGLASS = "e6904e f79617 f9c22b"
RIBBON = "6e2727 ae2334 e83b3b f68181"
GLYPH = "6b3e75 905ea9 a884f3 eaaded"


def item(iid, rows, parts, order="", extra=None, extra_big=None, rows_big=None):
    """16 x 16 icon, then the 32 x 32 card drawing from the same parts. extra / extra_big: {(x, y): '#rrggbb' or None}
    touches on top of each size."""
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), (iid, [len(r) for r in rows])
    s = frame(rows, parts, order)
    g = frame(rows_big or big(rows), parts, order)
    for grid, ex in ((s, extra), (g, extra_big)):
        for (x, y), c in (ex or {}).items():
            grid[y][x] = c
    MORE[iid] = [s, g]


def grid_from(paint, w=16, h=16):
    rows = [["."] * w for _ in range(h)]
    for (x, y), ch in paint.items():
        if 0 <= x < w and 0 <= y < h:
            rows[y][x] = ch
    return ["".join(r) for r in rows]


# ================================================================ 1. Uncommon (12)

# ---------------------------------------------------------------- echo_bell: a miner's iron bell, a faint echo beside it
item("echo_bell", [
    "................",
    "......hh........",
    ".....h..h.......",
    ".....h..h.......",
    ".....bbbb.......",
    "....bbbbbb..~...",
    "....bbbbbb..~...",
    "...bbbbbbbb..~..",
    "...bbbbbbbb..~..",
    "...bbbbbbbb..~..",
    "...bbbbbbbb..~..",
    "..rrrrrrrrrr..~.",
    "..rrrrrrrrrr.~..",
    "......kk........",
    "................",
    "................",
], dict(b=(IRON, 2, 1.4, NOFLECK), r=(IRON, 1, 0.8, NOFLECK), h=(IRON, 2, 0.5, NOFLECK), k="#3e3546",
        **{"~": "#9babb2"}), "krbh")

# ---------------------------------------------------------------- thorn_vest: a vest grown from bramble, thorns out
item("thorn_vest", [
    "................",
    "...t........t...",
    "...vvv....vvv...",
    "...vvvv..vvvv...",
    "..vvwvv..vvwvv..",
    ".tvvvwvmmvwvvvt.",
    "..vvvvwmmwvvvv..",
    "..vvvvvmmvvvvv..",
    ".tvvwvvmmvvwvvt.",
    "..vvvwvmmvwvvv..",
    "..vvvvvmmvvvvv..",
    "..vvvvvmmvvvvv..",
    "....t......t....",
    "................",
    "................",
    "................",
], dict(v=(LEAF, 1, 1.2, NOFLECK), m="#165a4c", w="#165a4c", t="#cd683d"), "tmwv")

# ---------------------------------------------------------------- second_wind: a wooden whistle, a puff of air curling
def _whistle():
    p = {}
    for y in range(16):
        for x in range(16):
            if (x - 10.0) ** 2 + (y - 10.5) ** 2 <= 3.7 ** 2:
                p[(x, y)] = "w"
    for y in (7, 8, 9):
        for x in range(2, 10):
            p[(x, y)] = "w"
        p[(1, y)] = "m"
    p[(7, 7)] = p[(8, 7)] = "."               # the window, cut into the top
    p[(7, 8)] = p[(8, 8)] = "n"
    for xy in ((8, 5), (9, 5), (10, 5), (11, 4), (11, 3), (10, 2), (9, 2), (8, 3), (8, 4)):
        p[xy] = "~"                            # the puff, curling up out of the window
    for xy in ((12, 1), (13, 1), (14, 2), (14, 3), (13, 4)):
        p[xy] = "~"
    p[(9, 3)] = "^"
    return grid_from(p)


item("second_wind", _whistle(), dict(w=(WOOD, 3, 1.2, NOFLECK), m=(WOOD, 1, 0.5, NOFLECK), n="#45293f",
                                     **{"~": "#c7dcd0", "^": "#ffffff"}), "nmw")

# ---------------------------------------------------------------- glyph_chalk: a stub of chalk, one glowing glyph
item("glyph_chalk", [
    "................",
    "..........%.....",
    "........%.%.%...",
    ".........%%%....",
    "........%%&%%...",
    ".........%%%....",
    "........%.%.%...",
    "......ee..%.....",
    ".....cccc.......",
    "....ccccc.......",
    "...ccccc........",
    "..ccccc.........",
    "..cccc..........",
    "...cc...........",
    "................",
    "................",
], dict(c=(PAPER, 1, 1.2, NOFLECK), e="#8ff8e2", **{"%": "#30e1b9", "&": "#8ff8e2"}), "ec")

# ---------------------------------------------------------------- wanderers_lantern: a travel lantern on a hook, warm
item("wanderers_lantern", [
    "................",
    "......hh........",
    ".....h..h.......",
    ".....h..h.......",
    "........h.......",
    "....cccccccc....",
    ".....cccccc.....",
    ".....fggggf.....",
    ".....fgllgf.....",
    ".....fgllgf.....",
    ".....fggggf.....",
    "....cccccccc....",
    ".....cccccc.....",
    "................",
    "................",
    "................",
], dict(h=(IRON, 2, 0.5, NOFLECK), c=(IRON, 1, 1.0, NOFLECK), f="#3e3546", g=(FLAMEGLASS, 1, 1.0, NOFLECK),
        l="#fbff86"), "lgfch")

# ---------------------------------------------------------------- fog_lantern: crystal glass, the fog pushed back
item("fog_lantern", [
    "................",
    "......hhhh......",
    ".....h....h.....",
    "......cccc......",
    "..^..cccccc..^..",
    ".~...gggggg...~.",
    ".~..gggggggg..~.",
    ".^..ggsggggg..^.",
    ".~..gggggggg..~.",
    "..~.gggggggg.~..",
    ".....gggggg.....",
    ".....cccccc.....",
    "......cccc......",
    "................",
    "................",
    "................",
], dict(h=(IRON, 2, 0.5, NOFLECK), c=(IRON, 1, 1.0, NOFLECK), g=(CRYSTAL, 1, 1.4, NOFLECK), s="#ffffff",
        **{"~": "#905ea9", "^": "#a884f3"}), "sgch")


# ---------------------------------------------------------------- heralds_horn: Bo's curled brass horn, a ribbon
def _horn():
    p = {}
    cx, cy = 6.0, 7.0
    for y in range(16):
        for x in range(16):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if 2.3 ** 2 < d2 <= 4.6 ** 2:
                p[(x, y)] = "t"
    for x, ys in ((10, (6, 7, 8)), (11, (5, 6, 7, 8, 9)), (12, (4, 5, 6, 7, 8, 9, 10))):
        for y in ys:
            p[(x, y)] = "t"
    for y in range(3, 12):
        p[(13, y)] = "e"
    for xy in ((2, 11), (1, 12)):
        p[xy] = "m"
    for xy in ((5, 12), (6, 12), (7, 12), (5, 13), (7, 13), (4, 14), (8, 14)):
        p[xy] = "r"
    return grid_from(p)


item("heralds_horn", _horn(), dict(t=(BRASS, 2, 1.4, NOFLECK), e=(BRASS, 1, 0.6, NOFLECK), m="#9e4539",
                                   r=(RIBBON, 2, 0.8, NOFLECK)), "rmte")

# ---------------------------------------------------------------- steady_hands: carving gloves, one finger pointing
item("steady_hands", [
    "................",
    "..........pp....",
    "..b.b.b...pp....",
    "..b.b.b...pp....",
    ".bbbbbbb..pp....",
    ".bbbbbbbpppppp..",
    ".bbbbbbpppppppp.",
    "..bbbbbpppppkpp.",
    "..bbbbbpppppppp.",
    "..bbbbbbpppppkp.",
    "..bbbbbbppppppp.",
    "..ddddd.cccccc..",
    "..ddddd.cccccc..",
    "................",
    "................",
    "................",
], dict(p=(PARCH, 2, 1.2, NOFLECK), b=(PARCH, 1, 1.0, NOFLECK), k="#966c6c", c=(LEATHER, 2, 0.6, NOFLECK),
        d=(LEATHER, 1, 0.6, NOFLECK)), "kpcbd")

# ---------------------------------------------------------------- spring_water: a gourd of water, a teal drop
item("spring_water", [
    "................",
    ".......kk...d...",
    ".......kk..dDd..",
    "......tttt.ddd..",
    "......gggg......",
    ".....gggggg.....",
    ".....gggggg.....",
    "......gggg......",
    ".....gggggg.....",
    "....gggggggg....",
    "...gggggggggg...",
    "...gggggggggg...",
    "...gggggggggg...",
    "....gggggggg....",
    ".....gggggg.....",
    "................",
], dict(g=(STRAW, 2, 1.4, NOFLECK), k=(CORK, 1, 0.6, NOFLECK), t=(CORD, 2, 0.5, NOFLECK), d="#30e1b9",
        D="#8ff8e2"), "Ddktg")

# ---------------------------------------------------------------- wayfarers_pack: a patched pack, stuffed, a strap loose
item("wayfarers_pack", [
    "................",
    ".....ssssss.....",
    "...ffffffffff...",
    "..ffffffffffff..",
    "..ffffffffffffu.",
    "..pfffffbbfffpu.",
    ".ppppppbbppppp.u",
    ".ppqqqqppppppp.u",
    ".ppqqqqppppppp.u",
    ".ppqqqqppppppp.u",
    ".pppppppppppppuu",
    ".pppppppppppppp.",
    "..pppppppppppp..",
    "................",
    "................",
    "................",
], dict(p=(PARCH, 2, 1.2, NOFLECK), f=(LEATHER, 2, 1.0, NOFLECK), s=(CREAM, 1, 0.8, NOFLECK), b="#f9c22b",
        q=(CLOTH, 2, 0.6, NOFLECK), u=(LEATHER, 2, 0.4, NOFLECK)), "bqfsup")


# ---------------------------------------------------------------- bargain_ribbon: a bow round a loose letter
def _bargain():
    p = {}
    cx, cy = 7.5, 9.0
    for y in range(16):
        for x in range(16):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if 3.4 ** 2 < d2 <= 5.6 ** 2:
                p[(x, y)] = "g"
    for xy in ((5, 8), (5, 9), (6, 10), (9, 8), (10, 9), (10, 10)):  # the letter's inner stroke, either side
        p[xy] = "g"
    for y in range(4, 15):
        p[(7, y)] = p[(8, y)] = "r"
    for xy in ((4, 1), (5, 1), (3, 2), (6, 2), (3, 3), (6, 3), (4, 4), (5, 4),
               (10, 1), (11, 1), (9, 2), (12, 2), (9, 3), (12, 3), (10, 4), (11, 4)):
        p[xy] = "r"
    p[(7, 3)] = p[(8, 3)] = p[(7, 4)] = p[(8, 4)] = "k"
    p[(7, 15)] = p[(8, 15)] = "."
    p[(6, 15)] = p[(9, 15)] = "r"
    return grid_from(p)


item("bargain_ribbon", _bargain(), dict(g=(GLYPH, 2, 1.0, NOFLECK), r=(RIBBON, 2, 0.8, NOFLECK), k="#ae2334"), "krg")


# ---------------------------------------------------------------- static_coil: a copper spring, a spark jumping off
def _coil():
    p = {}
    for y in range(4, 15):
        if y % 2 == 0:              # the front of a turn, lit
            for x in range(3, 10):
                p[(x, y)] = "c"
        else:                       # the back of the turn behind it, in shade, and the turn's two ends
            for x in range(3, 10):
                p[(x, y)] = "k"
            p[(2, y)] = p[(10, y)] = "c"
    for xy in ((12, 0), (12, 1), (11, 2), (12, 2), (13, 2), (14, 2), (13, 3), (13, 4), (12, 5)):
        p[xy] = "y"
    p[(12, 2)] = "Y"
    return grid_from(p)


item("static_coil", _coil(), dict(c=(COPPER, 3, 1.0, NOFLECK), k=(COPPER, 0, 0.4, NOFLECK), y="#f9c22b",
                                Y="#fbff86"), "Yyck")


# ================================================================ 2. Legendary (8)
EMBER = "6e2727 b33831 ea4f36 f57d4a"
GOLDFIRE = "f79617 f9c22b fbff86"
TEAL = "0b5e65 0b8a8f 0eaf9b 30e1b9 8ff8e2"
SHADE = "323353 3e3546 625565 7f708a"
PALE = "625565 7f708a 9babb2 c7dcd0"
COAL = "3e3546 45293f 6e2727 9e4539"
MOON = "7f708a 9babb2 c7dcd0 ffffff"

def _line(*pts):
    """1 px lines through the points (Bresenham), as a set of (x, y)."""
    out = set()
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x1 > x0 else -1), (1 if y1 > y0 else -1)
        err = dx + dy
        while True:
            out.add((x0, y0))
            if (x0, y0) == (x1, y1):
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy
    return out


def _mirror(pts, w=32):
    return pts + [(w - 1 - x, y) for x, y in reversed(pts)]


# ---------------------------------------------------------------- phoenix_plume: one long fiery feather, red to gold
item("phoenix_plume", [
    "............g...",
    "..........gggg..",
    ".........ggggg..",
    "........gggggg..",
    ".......ffggggg..",
    "......fffffgg...",
    ".....ffffffg....",
    "....ffffff......",
    "...fffffff......",
    "...ffffff.......",
    "..fffff.........",
    "..ffff..........",
    "..fff...........",
    ".s..............",
    "s...............",
    "................",
], dict(f=(EMBER, 2, 1.2, NOFLECK), g=(GOLDFIRE, 1, 1.0, NOFLECK), s=(CREAM, 1, 0.5, NOFLECK),
        **{"^": "#fbff86"}), "sgf",
    extra={(x, 14 - x): "#fdcbb0" for x in range(2, 12)},
    extra_big={(x, 29 - x): "#fdcbb0" for x in range(4, 24)})

# ---------------------------------------------------------------- storm_crown: an iron crown, a lightning rod, a bolt
item("storm_crown", [
    "........yy......",
    ".......yy.......",
    "......yyyy......",
    ".......yy.......",
    ".......y........",
    ".......p........",
    ".......p........",
    "..c....c....c...",
    "..cc..ccc..cc...",
    "..ccc.ccc.ccc...",
    "..ccccccccccc...",
    "..ccccccccccc...",
    "..bbbbbbbbbbb...",
    "..bbbbbbbbbbb...",
    "................",
    "................",
], dict(y=(GOLDFIRE, 1, 0.8, NOFLECK), p=(IRON, 3, 0.5, NOFLECK), c=(IRON, 2, 1.4, NOFLECK),
        b=(IRON, 1, 0.8, NOFLECK)), "ypbc", extra={(7, 12): "#4d9be6"},
    extra_big={(14, 24): "#4d9be6", (15, 24): "#8fd3ff", (14, 25): "#4d65b4", (15, 25): "#4d9be6"})

# ---------------------------------------------------------------- leviathan_scale: one big teal-blue scale, warm shine
_ring = [(3, 6), (3, 7), (4, 8), (4, 9), (5, 10), (6, 11), (7, 11), (8, 11), (9, 11), (10, 10), (11, 9), (11, 8),
         (12, 7), (12, 6)]
item("leviathan_scale", [
    "................",
    ".....ssssss.....",
    "...ssssssssss...",
    "..ssssssssssss..",
    "..ssssssssssss..",
    ".ssssssssssssss.",
    ".ssssssssssssss.",
    ".ssssssssssssss.",
    ".ssssssssssssss.",
    "..ssssssssssss..",
    "..ssssssssssss..",
    "...ssssssssss...",
    "....ssssssss....",
    ".....ssssss.....",
    "......ssss......",
    "................",
], dict(s=(TEAL, 2, 1.4, NOFLECK)), "s",
    extra={xy: "#0b5e65" for xy in _ring} | {(4, 3): "#fdcbb0", (5, 3): "#fbb954", (3, 4): "#fbb954",
                                                (4, 4): "#fbb954"},
    extra_big={xy: "#0b5e65" for xy in _line(*_mirror([(7, 12), (7, 14), (8, 16), (9, 18), (10, 20), (12, 22),
                                                        (14, 23), (15, 23)]))
               | _line(*_mirror([(11, 12), (11, 14), (12, 16), (13, 18), (15, 19)]))}
    | {xy: "#fbb954" for xy in ((10, 6), (11, 6), (12, 6), (9, 7), (10, 7), (7, 8), (8, 8), (6, 9), (7, 9), (6, 10))}
    | {xy: "#fdcbb0" for xy in ((8, 6), (9, 6), (7, 7), (8, 7))})

# ---------------------------------------------------------------- scholars_quill: a long quill, ink nib, teal glow
item("scholars_quill", [
    "..............v.",
    "............vvv.",
    "...........vvvv.",
    "..........vqvvv.",
    ".........vqvvv..",
    "........vqvvv...",
    ".......vqvvv....",
    "......vqvv......",
    ".....vqv........",
    ".....q..........",
    "....q...........",
    "...n............",
    "..n.............",
    ".n..............",
    "^...............",
    "................",
], dict(v=(PAPER, 1, 1.2, NOFLECK), q="#9babb2", n=("323353 484a77", 0, 0.6, NOFLECK), **{"^": "#30e1b9"}), "nqv")


# ---------------------------------------------------------------- twin_shadow: a dark wisp, a paler copy behind it
def _twin():
    shape = [(2, 4), (1, 5), (0, 6), (0, 6), (0, 6), (0, 5), (1, 5), (2, 5), (3, 5), (5, 6), (6, 7)]
    p = {}
    for ox, oy, ch in ((6, 0, "p"), (1, 4, "d")):
        for dy, (a, b) in enumerate(shape):
            for dx in range(a, b + 1):
                p[(ox + dx, oy + dy)] = ch
    p[(3, 7)] = p[(5, 7)] = "e"
    return grid_from(p)


item("twin_shadow", _twin(), dict(d=(SHADE, 1, 1.2, NOFLECK), p=(PALE, 2, 1.0, NOFLECK), e="#c7dcd0"), "edp")


# ---------------------------------------------------------------- ember_heart: a glowing coal heart, orange cracks
item("ember_heart", [
    "................",
    ".............^..",
    "...hhh....hhh...",
    "..hhhhh..hhhhh..",
    ".hhhhhhhhhhhhhh.",
    ".hhhhhhhhhhhhhh.",
    ".hhhhhhhhhhhhhh.",
    ".hhhhhhhhhhhhhh.",
    "..hhhhhhhhhhhh..",
    "...hhhhhhhhhh...",
    "....hhhhhhhh....",
    ".....hhhhhh.....",
    "......hhhh......",
    ".......hh.......",
    "................",
    "................",
], dict(h=(COAL, 1, 1.0, NOFLECK), **{"^": "#f79617"}), "h",
    extra={xy: "#f79617" for xy in ((7, 4), (7, 5), (6, 6), (5, 7), (4, 7), (8, 6), (9, 8), (10, 9), (11, 8),
                                       (7, 9), (7, 10))} | {(8, 7): "#f9c22b", (7, 8): "#f9c22b"},
    extra_big={xy: "#f79617" for xy in _line((15, 8), (14, 12), (16, 15), (15, 19), (15, 22))
               | _line((14, 12), (11, 14), (8, 15)) | _line((16, 15), (20, 17), (23, 16))
               | _line((15, 19), (12, 20))}
    | {xy: "#f9c22b" for xy in ((16, 15), (15, 16), (16, 16), (15, 17))})

# ---------------------------------------------------------------- seed_of_ages: a willow seed, one tiny green sprout
item("seed_of_ages", [
    "................",
    "..........LLL...",
    ".........LLLLL..",
    "...ll...gLLL....",
    "..llll..g.......",
    "...llllg........",
    ".......g........",
    "......sss.......",
    ".....sssss......",
    "....sssssss.....",
    "....sssssss.....",
    "....sssssss.....",
    ".....sssss......",
    "......sss.......",
    "................",
    "................",
], dict(s=(WOOD, 2, 1.4, NOFLECK), g=(LEAF, 1, 0.3, NOFLECK), l=(LEAF, 2, 1.2, NOFLECK), L=(LEAF, 2, 1.2, NOFLECK)),
    "glLs")


# ---------------------------------------------------------------- moon_halo: a thin ring of moon-white lily petals
def _halo(n, r, a, b, tilt=20, petals=6):
    """Pointed petals laid round a ring, each tipped along the ring and overlapping the next (a swirl).
    Petals alternate p / q so each one gets its own lit rim."""
    import math
    c = (n - 1) / 2
    p = {}
    for k in range(petals):
        th = math.radians(k * 360 / petals)
        px, py = c + r * math.cos(th), c + r * math.sin(th)
        ang = th + math.pi / 2 + math.radians(tilt)          # the petal's long axis: along the ring, tipped out
        ca, sa = math.cos(ang), math.sin(ang)
        for y in range(n):
            for x in range(n):
                u = (x - px) * ca + (y - py) * sa
                v = -(x - px) * sa + (y - py) * ca
                if abs(u) / a + (v / b) ** 2 <= 1:
                    p[(x, y)] = "pq"[k % 2]
    return grid_from(p, n, n)


item("moon_halo", _halo(16, 4.9, 2.9, 1.2), dict(p=(MOON, 2, 1.2, NOFLECK), q=(PALE, 2, 1.2, NOFLECK)), "pq",
     rows_big=_halo(32, 10.3, 6.0, 2.5))


# ================================================================ 3. Guardian (6)
THORN = "3e3546 45293f 7a3045 9e4539 cd683d"
STORM = "323353 484a77 4d65b4"
GEODE = "6b3e75 905ea9 a884f3 eaaded"
SKY = "4d9be6 8fd3ff ffffff"

# ---------------------------------------------------------------- silat_thorn: a long dark thorn, a curl of bramble
# The thorn hooks up to its point at the top right; a bramble stem crosses in front of it and curls up at the left.
item("silat_thorn", [
    "................",
    "..............t.",
    ".............tt.",
    "............ttt.",
    "..bbb......ttt..",
    ".b...b....tttt..",
    ".b.b.b...tttt...",
    ".b..bb..ttttt...",
    "..b....ttttt....",
    "...bbbbbbbtt....",
    ".....tttttbbb...",
    "....tttttt...l..",
    "...tttttt...ll..",
    "..ttttt.........",
    "..ttt...........",
    "................",
], dict(t=(THORN, 2, 1.3, NOFLECK), b=(LEAF, 1, 0.6, NOFLECK), l=(LEAF, 2, 0.5, NOFLECK)), "lbt")

# ---------------------------------------------------------------- ifrit_cinder: a crumb of flame on a dark stone
item("ifrit_cinder", [
    "................",
    ".........f......",
    "........ff......",
    "......f.fff.....",
    "......ffffF.....",
    ".....ffFFFff....",
    ".....fFFYFFf....",
    "......FYYYF.....",
    "....ssgFYFgss...",
    "...sssssggssss..",
    "..ssssssssssss..",
    "..sssssssssssss.",
    "..sssssssssssss.",
    "...ssssssssssss.",
    "....ssssssssss..",
    "................",
], dict(f=(EMBER, 2, 1.2, NOFLECK), F=(GOLDFIRE, 1, 0.8, NOFLECK), Y="#fbff86", g="#f79617",
        s=(SHADE, 1, 1.4, NOFLECK)), "YFfgs",
    extra={(7, 11): "#9e4539", (6, 12): "#9e4539", (6, 13): "#6e2727", (11, 10): "#9e4539", (12, 11): "#6e2727"},
    extra_big={xy: "#9e4539" for xy in _line((15, 19), (13, 22), (13, 25), (11, 27)) | _line((22, 20), (25, 23))}
    | {xy: "#f79617" for xy in ((14, 20), (15, 20), (13, 21))})

# ---------------------------------------------------------------- marid_stopper: a glass stopper, a storm swirled inside
item("marid_stopper", [
    "................",
    ".....gggggg.....",
    "...gggggggggg...",
    "..ggwwwwwwwwgg..",
    "..gwwwwwwwwwwg..",
    "..gwwwwwwwwwwg..",
    "..gwwwwwwwwwwg..",
    "..ggwwwwwwwwgg..",
    "...gggggggggg...",
    ".....gggggg.....",
    "......nnnn......",
    ".....rrrrrr.....",
    "......pppp......",
    ".......pp.......",
    ".......pp.......",
    "................",
], dict(g=(SKY, 0, 1.2, NOFLECK), w=(STORM, 0, 0.8, NOFLECK), n="#4d65b4", r=(SKY, 0, 0.8, NOFLECK),
        p=(PALE, 2, 1.0, NOFLECK)), "wgnrp",
    extra={xy: "#4d65b4" for xy in ((5, 4), (6, 4), (7, 4), (8, 4), (9, 4), (10, 5), (10, 6), (9, 7))}
    | {xy: "#4d65b4" for xy in ((4, 6), (5, 6), (6, 6))} | {(7, 5): "#f9c22b", (8, 6): "#f9c22b", (8, 5): "#fbff86"},
    extra_big={xy: "#4d65b4" for xy in _line((10, 8), (19, 8), (21, 10), (21, 13), (19, 15))
               | _line((8, 12), (9, 13), (14, 13)) | _line((12, 10), (16, 10))}
    | {xy: "#f9c22b" for xy in _line((16, 9), (14, 12), (17, 12), (15, 15))} | {(16, 11): "#fbff86"})

# ---------------------------------------------------------------- half_shadow: half a shadowy shape, cut straight down
# The left half of a hooded figure, the cut on x 11 (lit), so the half sits in the middle of the icon.
_HALF = ["...", "s", "sss", "ssss", "sssss", "ssEss", "sssss", "ssss", "ssssss", "sssssss", "sssssss",
         "ssssssss", "ssssssss", "s.sssss", "s.ss", "..."]
_HALF = ["." * (12 - len(r)) + r + "...." if r[0] != "." else "." * 16 for r in _HALF]
item("half_shadow", _HALF, dict(s=(SHADE, 1, 1.3, NOFLECK), E="#c7dcd0"), "Es",
     extra={(11, y): "#7f708a" for y in range(1, 15)})

# ---------------------------------------------------------------- leviathan_wake: a curling wave crest
item("leviathan_wake", [
    "................",
    "......ffff......",
    "....ffwwwwf.....",
    "...fwwwwwwwf....",
    "..fww...wwwwf...",
    "..fw.....wwww...",
    ".ff..ww...wwww..",
    ".f..wwww..wwww..",
    "....ww.w..wwwww.",
    ".....ww..wwwwww.",
    "...wwwwwwwwwwww.",
    "..wwwwwwwwwwwww.",
    ".wwwwwwwwwwwwww.",
    "................",
    "................",
    "................",
], dict(w=(TEAL, 2, 1.3, NOFLECK), f=(PAPER, 1, 0.8, NOFLECK)), "fw")

# ---------------------------------------------------------------- geode_core: a cracked geode, a violet-pink heart
# A rough stone broken open: a white quartz rim, violet crystal points round a deep middle, pink glints.
item("geode_core", [
    "................",
    "......rrr.......",
    "...rrrrrrrr.....",
    "..rrrrrqqqrrr...",
    ".rrrqqqcccqqrr..",
    ".rrqcccccccqrrr.",
    ".rqcccchhcccqrr.",
    ".rqccchhhhccqrr.",
    ".rqcccchhcccqrr.",
    ".rrqcccccccqrrr.",
    "..rrqqcccqqrrrr.",
    "..rrrrqqqrrrr...",
    "....rrrrrrrr....",
    "................",
    "................",
    "................",
], dict(r=(PEBBLE, 1, 1.3, NOFLECK), q="#c7dcd0", c=(GEODE, 1, 1.2, NOFLECK), h="#6b3e75"), "hcqr",
    extra={(6, 5): "#eaaded", (9, 6): "#eaaded", (5, 8): "#eaaded", (10, 9): "#eaaded",
           (3, 2): "#3e3546", (2, 3): "#3e3546", (12, 10): "#3e3546", (13, 9): "#3e3546", (11, 11): "#3e3546"},
    extra_big={xy: "#eaaded" for xy in ((12, 10), (13, 10), (19, 12), (19, 13), (10, 17), (11, 17), (21, 18),
                                        (20, 19))}
    | {xy: "#3e3546" for xy in _line((6, 4), (4, 6), (4, 8)) | _line((26, 17), (24, 20), (22, 22))})


# ================================================================ 4. Fog-touched (6): strong, with a price
# Drawn a little wrong: the Forgetting's violet fog (soft ~ and %, no outline) clings to each, never the app's plum.
FOG = {"~": "#a884f3", "%": "#905ea9"}


def _diag(x0, y0, n, dx=-1, dy=1):
    return {(x0 + i * dx, y0 + i * dy) for i in range(n)}


# ---------------------------------------------------------------- collectors_jar: an empty jar, lid ajar, fog inside
item("collectors_jar", [
    "................",
    ".........lll..%.",
    "......lllllll~..",
    ".....llllll.~~%.",
    ".....nnnnnn.....",
    "....gggggggg....",
    "...giiiiiiiig...",
    "..giii~~~iiiig..",
    "..gii~iii~iiig..",
    "..gi~i%%i~iiig..",
    "..gi~ii~i~iiig..",
    "..gii%ii~iiiig..",
    "..giii~~iiiiig..",
    "...gi%%~~~iig...",
    "....gggggggg....",
    "................",
], dict(l=(IRON, 2, 1.0, NOFLECK), n=(PALE, 1, 0.6, NOFLECK), g=(PALE, 2, 1.0, NOFLECK),
        i=(PALE, 3, 0.4, NOFLECK), **FOG), "lngi", extra={(3, 8): "#ffffff", (3, 9): "#ffffff"})

# ---------------------------------------------------------------- hollow_bell: a grey bell, a hole where the clapper was
item("hollow_bell", [
    "................",
    ".......hh.......",
    "......hhhh......",
    "......bbbb......",
    ".....bbbbbb.....",
    ".....bbbbbb.....",
    ".....bb..bb.....",
    ".....bb..bb.....",
    "....bbbbbbbb....",
    "...bbbbbbbbbb...",
    "..bbbbbbbbbbbb..",
    "..rrrrrrrrrrrr..",
    "....mmmmmmmm....",
    "~%..........%~..",
    ".~~%......%~~...",
    "................",
], dict(h=(IRON, 2, 1.0, NOFLECK), b=(PALE, 1, 1.2, NOFLECK), r=(PALE, 1, 0.6, NOFLECK), m="#3e3546",
        **FOG), "hrbm")

# ---------------------------------------------------------------- glass_lantern: a thin bright lantern, one hairline crack
item("glass_lantern", [
    ".......hh.......",
    "......h..h......",
    ".....cccccc.....",
    ".....gggggg.....",
    ".....gwwwwg.....",
    ".....gwwOwg.....",
    ".....gwOYwg.....",
    ".....gwYYwg.....",
    ".....gwOOwg.....",
    ".....gwwwwg.....",
    ".....gwwwwg.....",
    ".....gggggg.....",
    "....bbbbbbbb....",
    "..~%..bbbb..%~..",
    ".~%~~......~~%~.",
    "................",
], dict(h=(IRON, 2, 1.0, NOFLECK), c=(IRON, 2, 1.0, NOFLECK), g=(PALE, 2, 1.0, NOFLECK),
        w=(FLAMEGLASS, 2, 0.5, NOFLECK), O="#fbff86", Y="#ffffff", b=(IRON, 1, 1.0, NOFLECK), **FOG), "YOwgcbh",
    extra={xy: "#cd683d" for xy in _diag(9, 8, 3)},
    extra_big={xy: "#cd683d" for xy in _diag(19, 15, 7)})

# ---------------------------------------------------------------- whispering_map: an old map, violet writing drifting off
item("whispering_map", [
    "................",
    ".ppppppppppp....",
    ".ppppppppppp....",
    ".ppwwpwwwpww.~..",
    ".ppppppppppp..%.",
    ".ppwwwpwwpww~..~",
    ".ppppppppppp.%..",
    ".ppppppppppp....",
    ".ppppppppppp....",
    ".pprpprpkpkp....",
    ".ppppppppkpp....",
    ".pppppppkpkp....",
    ".ppppppppppp....",
    "..pppppppppp....",
    "...ppppppppp....",
    "................",
], dict(p=(PARCH, 2, 1.0, NOFLECK), w="#905ea9", r="#9e4539", k="#ae2334", **FOG), "wrkp")


# ---------------------------------------------------------------- hush_stone: a smooth grey egg-stone, dust-moth wings
def _hush():
    p = {}
    for y in range(16):
        for x in range(16):
            ry = 6.4
            rx = 5.4 if y >= 9 else 5.4 - (9 - y) * 0.22          # an egg: narrower at the top
            if ((x - 7.5) / rx) ** 2 + ((y - 8.6) / ry) ** 2 <= 1:
                p[(x, y)] = "s"
    wings = {6: (4, 11), 7: (4, 5, 10, 11), 8: (4, 5, 6, 9, 10, 11), 9: (5, 6, 9, 10), 10: (5, 10)}
    for y, xs in wings.items():
        for x in xs:
            p[(x, y)] = "m"
    for y in (8, 9, 10):
        p[(7, y)] = p[(8, y)] = "d"
    p[(6, 7)] = p[(9, 7)] = "d"
    for xy in ((1, 14), (2, 15), (13, 14), (14, 15), (12, 15)):
        p[xy] = "~"
    for xy in ((1, 13), (14, 14), (3, 15)):
        p[xy] = "%"
    return grid_from(p)


item("hush_stone", _hush(), dict(s=(PALE, 1, 1.2, NOFLECK), m="#c7dcd0", d="#625565", **FOG), "dms")

# ---------------------------------------------------------------- unwritten_page: a blank page, fog seeping from its edge
item("unwritten_page", [
    "................",
    "..ppppppppp.....",
    "..pppppppppe....",
    "..pppppppppee...",
    "..ppppppppppp...",
    "..ppppppppppp~..",
    "..pppppppppp~%..",
    "..ppppppppppp.~.",
    "..pppppppppp~~%.",
    "..ppppppppp%~..~",
    "..pppppppppp~%..",
    "..ppppppppp~%~..",
    "..pppppppp%~~.~.",
    "..ppppppp~%~%...",
    "...~%~~%~~.~....",
    ".....~..%.......",
], dict(p=(PAPER, 1, 1.0, NOFLECK), e=(PAPER, 0, 0.5, NOFLECK), **FOG), "ep")


# ================================================================ 5. Echo (5): a Common remembered wrongly
# Each is its partner Common's own part map (same object, same pose) shaded in the Echo magentas, with a faint second
# edge in #831c5d a little off its right side, as if the object echoes. So a player sees at once which item it replaced.
ECHO = "45293f 831c5d c32454 f04f78 f68181"
ECHO_DIM = "45293f 753c54 831c5d c32454"


def _echo_edge(grid, off):
    """The silhouette shifted right by off px; its rim, where it lands on empty space with a gap from the shape,
    becomes the faint echo line."""
    H, W = len(grid), len(grid[0])
    full = {(x, y) for y in range(H) for x in range(W) if grid[y][x]}
    moved = {(x + off, y) for x, y in full}
    near = lambda x, y: any((x + dx, y + dy) in full for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)))
    for x, y in moved:
        rim = any((x + dx, y + dy) not in moved for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        if rim and 0 <= x < W and not near(x, y):
            grid[y][x] = "#831c5d"
    return grid


def echo(iid, partner, parts):
    rows, _, order = items_v2.ROWS[partner]
    item(iid, rows, parts, order)
    _echo_edge(MORE[iid][0], 2)
    _echo_edge(MORE[iid][1], 3)


echo("echo_pebble", "pebble_charm", dict(p=(ECHO, 2, 1.6, NOFLECK), c=(ECHO_DIM, 2, 0.5, NOFLECK)))
echo("echo_feather", "lucky_feather", dict(f=(ECHO, 2, 1.2, NOFLECK), q="#fca790"))
echo("echo_kettle", "kettle", dict(k=(ECHO, 2, 1.4, NOFLECK), s=(ECHO, 2, 0.5, NOFLECK), h=(ECHO, 1, 0.5, NOFLECK),
                                    b="#45293f", **{"~": "#f68181"}))
echo("echo_scarf", "muffle_scarf", dict(w=(ECHO, 2, 1.0, NOFLECK), c=("831c5d f68181 fca790", 1, 0.8, NOFLECK),
                                         f="#fca790"))
echo("echo_tinder", "tinder_pouch", dict(p=(ECHO, 1, 1.2, NOFLECK), t=(ECHO_DIM, 2, 0.5, NOFLECK), e="#f04f78",
                                          E="#f68181"))


# ================================================================ 6. Relics (6): objects you use, a touch chunkier
# Plans go to plans/relic_<id>[_big].txt; the pictures to web/game-art/adventure/relics/<id>[_big].png.
RELICS = set()


def relic(iid, *a, **k):
    item(iid, *a, **k)
    RELICS.add(iid)


# ---------------------------------------------------------------- brazier_flask: a round flask, a warm glow inside
def _flask():
    p = {}
    body = {(x, y) for y in range(16) for x in range(16) if ((x - 7.5) / 6.6) ** 2 + ((y - 9.5) / 5.0) ** 2 <= 1}
    for x, y in body:
        if any((x + dx, y + dy) not in body for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            p[(x, y)] = "g"
        else:
            e = ((x - 7.5) / 4.2) ** 2 + ((y - 10.3) / 3.0) ** 2
            p[(x, y)] = "Y" if e < 0.3 else "O" if e < 0.9 else "o"
    for y in (3, 4):
        for x in range(6, 10):
            p[(x, y)] = "g"
    for y in (1, 2):
        for x in range(5, 11):
            p[(x, y)] = "c"
    return grid_from(p)


relic("brazier_flask", _flask(), dict(g=(PALE, 2, 1.0, NOFLECK), o=(EMBER, 2, 0.8, NOFLECK),
                                      O=(FLAMEGLASS, 1, 0.6, NOFLECK), Y="#fbff86", c=(CORK, 1, 1.0, NOFLECK)),
      "cYOog", extra={(4, 7): "#ffffff", (3, 8): "#ffffff"})

# ---------------------------------------------------------------- storm_bottle: a corked bottle, a thundercloud inside
relic("storm_bottle", [
    "................",
    ".....cccccc.....",
    ".....cccccc.....",
    "......gggg......",
    ".....gggggg.....",
    "...gggggggggg...",
    "..gwwwwwwwwwwg..",
    "..gwwwkkwkkwwg..",
    "..gwwkkkkkkkwg..",
    "..gwwwwwwbwwwg..",
    "..gwwwwwbwwwwg..",
    "..gwwwwbbbwwwg..",
    "..gwwwwwbwwwwg..",
    "..gwwwwbwwwwwg..",
    "...gggggggggg...",
    "................",
], dict(c=(CORK, 1, 1.0, NOFLECK), g=(PALE, 2, 1.0, NOFLECK), w=(STORM, 1, 0.6, NOFLECK),
        k=(PALE, 1, 1.0, NOFLECK), b="#f9c22b"), "bkwgc", extra={(9, 9): "#fbff86", (3, 6): "#ffffff"})

# ---------------------------------------------------------------- fog_bell: a handbell, the fog parting round it
relic("fog_bell", [
    "................",
    ".......hh.......",
    ".......hh.......",
    "......bbbb......",
    ".....bbbbbb.....",
    ".....bbbbbb.....",
    ".....bbbbbb.....",
    ".....bbbbbb.....",
    "....bbbbbbbb....",
    "...bbbbbbbbbb...",
    "..bbbbbbbbbbbb..",
    "~.rrrrrrrrrrrr.~",
    "%~.....kk.....~%",
    ".%~~........~~%.",
    "..%~~~....~~~%..",
    "....%~....~%....",
], dict(h=(WOOD, 2, 1.0, NOFLECK), b=(BRASS, 1, 1.2, NOFLECK), r=(BRASS, 1, 0.6, NOFLECK),
        k=(IRON, 1, 1.0, NOFLECK), **FOG), "krbh")

# ---------------------------------------------------------------- muffle_whistle: a reed whistle, a Muffle-hood tassel
# The tassel is the tip of a Muffle's hood: purple, with its yellow pom.
relic("muffle_whistle", [
    "................",
    "...........eee..",
    "..........eeee..",
    ".........rrrre..",
    "........rrrrr...",
    ".......rrrrr....",
    "......rrrrr.....",
    ".....rrrrr......",
    "....rrrrr.......",
    "...rrrrr........",
    "...rrrr.........",
    "...c............",
    "..hhhh..........",
    "..hhhhhh........",
    "....hhhYY.......",
    "................",
], dict(r=(STRAW, 2, 1.0, NOFLECK), e=(CORK, 1, 1.0, NOFLECK), c="#694f62", h=(INK, 3, 1.0, NOFLECK),
        Y=(BRASS, 2, 1.0, NOFLECK)), "Yhcer",
    extra={(9, 5): "#4c3e24", (7, 7): "#4c3e24", (5, 9): "#4c3e24"},
    extra_big={xy: "#4c3e24" for xy in ((18, 10), (19, 10), (14, 14), (15, 14), (10, 18), (11, 18))})

# ---------------------------------------------------------------- hourglass: a wooden hourglass, violet fog for sand
relic("hourglass", [
    "................",
    ".wwwwwwwwwwwwww.",
    ".wwwwwwwwwwwwww.",
    "..p.gggggggg.p..",
    "..p.gffffffg.p..",
    "..p..gffffg..p..",
    "..p...gffg...p..",
    "..p....gg....p..",
    "..p....fg....p..",
    "..p...gfgg...p..",
    "..p..gggfgg..p..",
    "..p.ggggffgg.p..",
    "..p.gffffffg.p..",
    ".wwwwwwwwwwwwww.",
    ".wwwwwwwwwwwwww.",
    "................",
], dict(w=(WOOD, 2, 1.0, NOFLECK), p=(WOOD, 2, 0.6, NOFLECK), g=(PALE, 2, 0.8, NOFLECK),
        f=(GLYPH, 1, 1.0, NOFLECK)), "fgpw")

# ---------------------------------------------------------------- rope: a coil of rope, the end knotted
relic("rope", [
    "................",
    ".....rrrrrr.....",
    "...rrrrrrrrrr...",
    "..rrr......rrr..",
    ".rrr.rrrrrr.rrr.",
    ".rr.rrr..rrr.rr.",
    ".rr.rr.rr.rr.rr.",
    ".rr.rr.rr.rr.rr.",
    ".rr.rrr..rrr.rr.",
    ".rrr.rrrrrrrrrr.",
    "..rrr......rrr..",
    "...rrrrrrrrrr...",
    ".....rrrrrrtt...",
    "...........kkk..",
    "............kee.",
    "................",
], dict(r=(PARCH, 2, 1.0, NOFLECK), t=(PARCH, 2, 0.5, NOFLECK), k=(PARCH, 1, 0.8, NOFLECK),
        e="#fdcbb0"), "ektr")
for _g, _m in zip(MORE["rope"], (3, 4)):          # the twist: a darker stripe slanting across the strands
    for _y, _row in enumerate(_g):
        for _x, _c in enumerate(_row):
            if _c in ("#ab947a", "#fdcbb0") and (_x + _y) % _m == 0:
                _row[_x] = "#966c6c" if _c == "#ab947a" else "#ab947a"


def preview(path, scale=4, ids=None):
    from PIL import Image
    ids = ids or list(MORE)
    cols, cell = 4, 50
    rows_n = -(-len(ids) // cols)
    im = Image.new("RGBA", (cols * cell * scale, rows_n * 34 * scale), (36, 132, 96, 255))
    for k, iid in enumerate(ids):
        ox, oy, dx = (k % cols) * cell, (k // cols) * 34, 0
        for g in MORE[iid]:
            for y, r in enumerate(g):
                for x, c in enumerate(r):
                    if c:
                        rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
                        for a in range(scale):
                            for b in range(scale):
                                im.putpixel(((ox + dx + x) * scale + a, (oy + y) * scale + b), rgb)
            dx += len(g[0]) + 1
    im.save(path)


if __name__ == "__main__":
    args = sys.argv[1:]
    out = args.pop(0) if args and args[0].endswith(".png") else None
    ids = args or list(MORE)
    (HERE / "plans").mkdir(exist_ok=True)
    foes_v2.HERE = HERE  # write_plan writes to HERE / "plans": this folder's plans
    for iid in ids:
        for g in MORE[iid]:
            kind = "relic" if iid in RELICS else "item"
            name = f"{kind}_{iid}" + ("_big" if len(g) == 32 else "")
            write_plan(name, g, f"{kind.title()} {iid} ({len(g)} px)")
    if out:
        preview(out, ids=ids)
