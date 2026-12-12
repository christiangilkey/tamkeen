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
from foes_v2 import frame, write_plan  # noqa: E402
from items_v2 import (big, NOFLECK, PEBBLE, CORD, LEATHER, STRAW, LEAF, CREAM, CLOTH, PARCH, IRON,  # noqa: E402,F401
                      BRASS, CORK, PAPER)

MORE = {}
WOOD = "45293f 7a3045 9e4539 cd683d e6904e"
CANVAS = "45293f 694f62 966c6c ab947a"
COPPER = "6e2727 9e4539 cd683d f57d4a fbb954"
CRYSTAL = "4d65b4 4d9be6 8fd3ff ffffff"
FLAMEGLASS = "e6904e f79617 f9c22b"
RIBBON = "6e2727 ae2334 e83b3b f68181"
GLYPH = "6b3e75 905ea9 a884f3 eaaded"


def item(iid, rows, parts, order="", extra=None, extra_big=None):
    """16 x 16 icon, then the 32 x 32 card drawing from the same parts. extra / extra_big: {(x, y): '#rrggbb' or None}
    touches on top of each size."""
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), (iid, [len(r) for r in rows])
    s = frame(rows, parts, order)
    g = frame(big(rows), parts, order)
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
            name = f"item_{iid}" + ("_big" if len(g) == 32 else "")
            write_plan(name, g, f"Item {iid} ({len(g)} px)")
    if out:
        preview(out, ids=ids)
