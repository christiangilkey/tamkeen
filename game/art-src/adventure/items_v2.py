"""Adventure items (game/adventure-art-brief.md 1.5) drawn to game/ART-STYLE.md by the asset chat.

Each icon is typed here by hand as a part map, one letter a part, and shaded by foes_v2.frame(): a part's ramp
(Resurrect 64, darkest first) lit from the top left, the one #2e222f outline round the outside. Two sizes, each its own
drawing (never scaled): 16 x 16 for the HUD strip and the item on the ground, 32 x 32 (<id>_big) for the item card.
Writes plans/item_<id>[_big].txt, which the Aseprite drawing (through the MCP) must match pixel for pixel, and
preview/items.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/items_v2.py [id ...]
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import HERE, frame, write_plan  # noqa: E402

# Ramps, darkest first (Resurrect 64 only)
PEBBLE = "3e3546 625565 7f708a 9babb2 c7dcd0"
CORD = "45293f 694f62 966c6c ab947a"
LEATHER = "45293f 7a3045 9e4539 cd683d e6904e"
STRAW = "4c3e24 676633 a2a947 d5e04b"
LEAF = "165a4c 239063 1ebc73 91db69"
FEATHER = "6e2727 b33831 ea4f36 f57d4a fbb954"
STONE = "3e3546 625565 7f708a 9babb2"
DEW = "4d65b4 4d9be6 8fd3ff"
SHELL = "753c54 a24b6f cf657f ed8099 fca790"
GLASS = "323353 484a77 4d9be6 8fd3ff"
CORK = "7a3045 9e4539 cd683d"
WOOL = "6e2727 b33831 ea4f36 f57d4a"
CREAM = "9babb2 c7dcd0 fdcbb0"
ROOT = "4c3e24 694f62 966c6c ab947a"
CLOTH = "323353 484a77 4d65b4 4d9be6"
PAPER = "9babb2 c7dcd0 ffffff"
INK = "323353 45293f 6b3e75 905ea9 a884f3"
PARCH = "694f62 966c6c ab947a fdcbb0"
IRON = "3e3546 625565 7f708a 9babb2 c7dcd0"
BRASS = "9e4539 f79617 f9c22b fbff86"

NOFLECK = 0          # a part's 4th number: fleck strength (0: none; small icons stay clean)

ITEMS = {}
ROWS = {}             # iid -> (rows, parts, order): the part maps, so Echo items can redraw them


def big(rows):
    """The 32 x 32 card drawing's part map: Scale2x (EPX) on the letters, so curves and diagonals come out round
    instead of as doubled stair-steps. Shading and the outline are then worked out at 32 px by frame()."""
    H, W = len(rows), len(rows[0])
    at = lambda x, y: rows[y][x] if 0 <= x < W and 0 <= y < H else "."
    out = [[None] * (2 * W) for _ in range(2 * H)]
    for y in range(H):
        for x in range(W):
            p, a, b, c, d = at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)
            out[2 * y][2 * x] = a if c == a and c != d and a != b else p
            out[2 * y][2 * x + 1] = b if a == b and a != c and b != d else p
            out[2 * y + 1][2 * x] = c if d == c and d != b and c != a else p
            out[2 * y + 1][2 * x + 1] = d if b == d and b != a and d != c else p
    return ["".join(r) for r in out]


def item(iid, rows, parts, order="", extra=None):
    """16 x 16 icon, then the 32 x 32 card drawing from the same parts (extra: {(x, y): '#rrggbb'} touches on top)."""
    ROWS[iid] = (rows, parts, order)
    g = frame(big(rows), parts, order)
    for (x, y), c in (extra or {}).items():
        g[y][x] = c
    ITEMS.setdefault(iid, []).extend([frame(rows, parts, order), g])


# ---------------------------------------------------------------- pebble_charm: a smooth river pebble on a cord
item("pebble_charm", [
    "................",
    ".......cc.......",
    "......c..c......",
    "......c..c......",
    ".......cc.......",
    ".......cc.......",
    ".....pppppp.....",
    "...pppppppppp...",
    "..pppppppppppp..",
    "..pppppppppppp..",
    "..pppppppppppp..",
    "..ppppppppppp...",
    "...pppppppppp...",
    ".....ppppppp....",
    "................",
    "................",
], dict(p=(PEBBLE, 2, 1.6, NOFLECK), c=(CORD, 2, 0.5, NOFLECK)), "cp")

# ---------------------------------------------------------------- thick_hide: a folded patch of tough hide, stitched
item("thick_hide", [
    "................",
    "................",
    "...hhhhhhhhuu...",
    "..hhhhhhhhhuuu..",
    "..hshshshshuuu..",
    "..hhhhhhhhhhuu..",
    "..shhhhhhhhhhs..",
    "..hhhhhhhhhhhh..",
    "..shhhhhhhhhhs..",
    "..hhhhhhhhhhhh..",
    "..shhhhhhhhhhs..",
    "..hhhhhhhhhhhh..",
    "...hshshshshh...",
    "...hhhhhhhhhh...",
    "................",
    "................",
], dict(h=(LEATHER, 2, 1.2, NOFLECK), u=(LEATHER, 3, 0.8, NOFLECK), s="#fbb954"), "uh")

# ---------------------------------------------------------------- quick_sandals: a woven sandal, a little wing of grass
item("quick_sandals", [
    "................",
    "...sss....sss...",
    "..sssss..sssss..",
    "..ttttt..ttttt..",
    "..sssss..sssss..",
    "..sssss..sssss..",
    "...sss....sss...",
    "...ttt....ttt...",
    "...sss....sss...",
    ".g.sss....sss.g.",
    ".ggsss....sssgg.",
    "..gsss....sssg..",
    "...sss....sss...",
    "....s......s....",
    "................",
    "................",
], dict(s=(STRAW, 2, 1.0, NOFLECK), t=(LEATHER, 2, 0.5, NOFLECK), g=(LEAF, 2, 1.0, NOFLECK)), "tgs")

# ---------------------------------------------------------------- lucky_feather: a single bright feather
item("lucky_feather", [
    "................",
    ".............f..",
    "...........fff..",
    "..........ffqf..",
    ".........ffqff..",
    "........ffqff...",
    ".......ffqff....",
    "......ffqff.....",
    ".....ffqff......",
    "....ffqff.......",
    "....fqff........",
    "...fqf..........",
    "..qq............",
    ".q..............",
    "................",
    "................",
], dict(f=(FEATHER, 2, 1.2, NOFLECK), q="#fdcbb0"), "qf")

# ---------------------------------------------------------------- whetstone: a grey whetstone with a spark
item("whetstone", [
    "................",
    "...........y....",
    "..........yWy...",
    "...........y....",
    "................",
    "........tttttt..",
    ".....ttttttttt..",
    "..tttttttttttt..",
    ".ttttttttttttss.",
    ".sssssssssssss..",
    ".ssssssssssss...",
    "..ssssssssss....",
    "................",
    "................",
    "................",
    "................",
], dict(t=(STONE, 2, 0.8, NOFLECK), s=(STONE, 1, 0.6, NOFLECK), y="#f9c22b", W="#fbff86"), "yWts")

# ---------------------------------------------------------------- cooling_leaf: a broad leaf with a cool dewdrop
item("cooling_leaf", [
    "................",
    "..........ll....",
    "........lllll...",
    "......lllllll...",
    ".....llllllllll.",
    "....lllllllllll.",
    "...llllllmllll..",
    "...lllllmllll...",
    "..lllllmlllll...",
    "..llllmllldd....",
    "..lllmlllddWd...",
    "..llmllll.ddd...",
    ".m..llll........",
    "m...............",
    "................",
    "................",
], dict(l=(LEAF, 2, 1.2, NOFLECK), m="#165a4c", d=(DEW, 1, 1.0, NOFLECK), W="#ffffff"), "Wdml")

# ---------------------------------------------------------------- tinder_pouch: a small pouch, an ember peeking out
item("tinder_pouch", [
    "................",
    "......e.........",
    ".....eEe..e.....",
    "......eEEe......",
    "......tttt......",
    ".....tttttt.....",
    "......pppp......",
    "....pppppppp....",
    "...pppppppppp...",
    "..pppppppppppp..",
    "..pppppppppppp..",
    "..pppppppppppp..",
    "...pppppppppp...",
    "....pppppppp....",
    "................",
    "................",
], dict(p=(LEATHER, 2, 1.2, NOFLECK), t=(CORD, 2, 0.5, NOFLECK), e="#ea4f36", E="#f9c22b"), "eEtp")

# ---------------------------------------------------------------- tide_shell: a spiral shell with a teal shimmer
item("tide_shell", [
    "................",
    "................",
    "......sssss.^...",
    ".....sssssss.~..",
    "....sssrrrsss.~.",
    "...sssrsssrss...",
    "...ssrssrssrs...",
    "...ssrssrrsrs...",
    "...sssrsssrss...",
    "....sssrrrsss...",
    "....ssssssssss..",
    ".~...ssssssssss.",
    ".......ssssss...",
    "................",
    "................",
    "................",
], dict(s=(SHELL, 2, 1.2, NOFLECK), r="#753c54", **{"~": "#30e1b9", "^": "#8ff8e2"}), "rs")

# ---------------------------------------------------------------- moth_jar: a little jar with a pale moth inside
item("moth_jar", [
    "................",
    ".....kkkkkk.....",
    ".....kkkkkk.....",
    "......jjjj......",
    "....jjjjjjjj....",
    "...jjjjjjjjjj...",
    "...jmmjjjjmmj...",
    "...jmmmMMmmmj...",
    "...jjmmMMmmjj...",
    "...jjnjMMjnjj...",
    "...jjjjjjjjjj...",
    "...jjjjjjjjjj...",
    "....jjjjjjjj....",
    "................",
    "................",
    "................",
], dict(j=(GLASS, 2, 1.3, NOFLECK), k=(CORK, 1, 0.8, NOFLECK), m="#fdcbb0", n="#ab947a", M="#45293f"), "mnMkj")

# ---------------------------------------------------------------- muffle_scarf: a knitted Muffle scarf
item("muffle_scarf", [
    "................",
    ".....cwwwcw.....",
    "...wwwcwwwcww...",
    "..wcwww..wwcww..",
    "..wwc......wcw..",
    "..www......wwc..",
    "..cwwwc..wcwww..",
    "...cwwwcwwwcw...",
    "....cwwwcwww....",
    ".....cw..cw.....",
    ".....wc...cw....",
    "....ww....wc....",
    "....cw.....wc...",
    "....f.f...f.f...",
    "................",
    "................",
], dict(w=(WOOL, 2, 1.0, NOFLECK), c=(CREAM, 1, 0.8, NOFLECK), f="#c7dcd0"), "wc")

# ---------------------------------------------------------------- root_boots: boots with roots growing from the soles
item("root_boots", [
    "................",
    "...uuuuu........",
    "...uuuuu........",
    "...bbbbb........",
    "...bbbbb........",
    "...bbbbb........",
    "...bbbbbbb......",
    "...bbbbbbbbb....",
    "...bbbbbbbbbb...",
    "..oooooooooooo..",
    "...%..&...%.....",
    "..%...&&...%....",
    ".%...&..&...%...",
    "........&.......",
    "................",
    "................",
], dict(b=(LEATHER, 2, 1.2, NOFLECK), u=(LEATHER, 3, 0.6, NOFLECK), o="#45293f",
        **{"%": "#966c6c", "&": "#ab947a"}), "uob")

# ---------------------------------------------------------------- hint_pouch: a pouch with a card corner sticking out
item("hint_pouch", [
    "................",
    "........kkk.....",
    ".......kkkkk....",
    "......kkkkkk....",
    ".....tkkkkt.....",
    "....tttttttt....",
    ".....pppppp.....",
    "....pppppppp....",
    "...pppppppppp...",
    "..pppppppppppp..",
    "..pppppppppppp..",
    "..pppppppppppp..",
    "...pppppppppp...",
    "....pppppppp....",
    "................",
    "................",
], dict(p=(CLOTH, 2, 1.2, NOFLECK), t=(CORD, 2, 0.5, NOFLECK), k=(PAPER, 1, 0.8, NOFLECK)), "tkp")

# ---------------------------------------------------------------- ink_drop: a single drop of the Collector's ink
item("ink_drop", [
    "................",
    ".......i........",
    ".......i........",
    "......iii.......",
    "......iii.......",
    ".....iiiii......",
    ".....iiiii......",
    "....iiiiiii.....",
    "...iiiiiiiii....",
    "...iiiiiiiii....",
    "...iiiiiiiii....",
    "...iiiiiiiii....",
    "....iiiiiii.....",
    ".....iiiii......",
    "................",
    "................",
], dict(i=(INK, 2, 1.6, NOFLECK)), "i")

# ---------------------------------------------------------------- trail_map: a rolled map with a dotted trail
item("trail_map", [
    "................",
    "................",
    "..rr............",
    ".rrrmmmmmmmmm...",
    ".rrrmmmmmmmmmm..",
    ".rrrmtmmmmmmmm..",
    ".rrrmmtmmmmmmm..",
    ".rrrmmmmtmmmmm..",
    ".rrrmmmmmmtmmm..",
    ".rrrmmmmmmmmxm..",
    ".rrrmmmmmmmmmm..",
    ".rrrmmmmmmmmmrr.",
    "..rr........rrr.",
    "................",
    "................",
    "................",
], dict(m=(PARCH, 2, 1.0, NOFLECK), r=(PARCH, 1, 1.0, NOFLECK), t="#b33831", x="#e83b3b"), "txmr")

# ---------------------------------------------------------------- kettle: a small travel kettle, steaming
item("kettle", [
    "................",
    "..........~.....",
    "....hhhh...~....",
    "...h....h.~.....",
    "...h.kk.h....~..",
    "...hkkkkh...~...",
    "...kkkkkkk...~..",
    "..kkkkkkkkk.....",
    "..kkkkkkkkkkss..",
    "..kkkkkkkkkks...",
    "..kkkkkkkkkks...",
    "..kkkkkkkkkk....",
    "...kkkkkkkk.....",
    "....bbbbbb......",
    "................",
    "................",
], dict(k=(IRON, 2, 1.4, NOFLECK), s=(IRON, 2, 0.5, NOFLECK), h=(IRON, 1, 0.5, NOFLECK), b="#3e3546",
        **{"~": "#c7dcd0"}), "hskb")

# ---------------------------------------------------------------- bright_button: a shiny brass button
item("bright_button", [
    "................",
    "................",
    "......bbbb......",
    "....bbbbbbbb....",
    "...bbbbbbbbbb...",
    "...bbbrrrrbbb...",
    "..bbbrbbbbrbbb..",
    "..bbbrbhbhrbbb..",
    "..bbbrbbbbrbbb..",
    "..bbbrbhbhrbbb..",
    "...bbbrrrrbbb...",
    "...bbbbbbbbbb...",
    "....bbbbbbbb....",
    "......bbbb......",
    "................",
    "................",
], dict(b=(BRASS, 2, 1.4, NOFLECK), r="#9e4539", h="#4c3e24"), "hrb")


def preview(scale=4):
    from PIL import Image
    ids = list(ITEMS)
    cols = 4
    cell = 50
    rows_n = -(-len(ids) // cols)
    im = Image.new("RGBA", (cols * cell * scale, rows_n * 34 * scale), (36, 132, 96, 255))
    for k, iid in enumerate(ids):
        ox, oy = (k % cols) * cell, (k // cols) * 34
        dx = 0
        for g in ITEMS[iid]:
            for y, r in enumerate(g):
                for x, c in enumerate(r):
                    if c:
                        rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
                        for a in range(scale):
                            for b in range(scale):
                                im.putpixel(((ox + dx + x) * scale + a, (oy + y) * scale + b), rgb)
            dx += len(g[0]) + 1
    (HERE / "preview").mkdir(exist_ok=True)
    im.save(HERE / "preview" / "items.png")


if __name__ == "__main__":
    for iid in sys.argv[1:] or ITEMS:
        for g in ITEMS[iid]:
            name = f"item_{iid}" + ("_big" if len(g) == 32 else "")
            print(name, write_plan(name, g, f"Item {iid} ({len(g)} px)"), "colours")
    preview()
