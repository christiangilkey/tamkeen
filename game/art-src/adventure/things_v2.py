"""Willow falls' things (the Waystone, the satchel), drawn to game/ART-STYLE.md by the asset chat.

Same method as foes_v2.py: each frame is a hand-typed part map, shaded by foes_v2.frame (Resurrect 64 only, light from
the top left, flecks, one #2e222f outline outside only). Writes plans/<name>_<n>.txt, which the Aseprite drawing
(through the MCP) must match pixel for pixel, and preview/<name>.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/things_v2.py [name ...]
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from foes_v2 import HERE, OUT, frame, write_plan  # noqa: E402

STONE = "45293f 3e3546 625565 7f708a 9babb2 c7dcd0"                # the fog's dead grey: cool, violet in the dark
MOSSG = "165a4c 239063 547e64 92a984"                               # wet moss: deep green to sage
TEAL_DEEP, TEAL, TEAL_PALE = "#0eaf9b", "#30e1b9", "#8ff8e2"        # the Remembered teal

# ================================================================ The Waystone: a Muffle standing stone, grey and
# moss-hemmed, leaning a little to the right, its top chipped on the right. Five Muffle glyphs carved top to bottom.
# Frame 0 dormant; frames 1-5 one more glyph lit (top first) for each card answered; frame 6 awake: all lit, the
# stone's lit edge gone teal and motes of light rising. 48 x 48, its moss on the ground at row 45.
# The stone's edges, typed row by row (left, right): its top high on the left and sloping down to a chip on the right,
# a notch in the left side at rows 22-23 and in the right at row 30, widening to the moss.
EDGES = {4: (19, 22), 5: (18, 24), 6: (18, 26), 7: (17, 27), 8: (17, 28), 9: (17, 29), 10: (16, 29), 11: (16, 30),
         12: (16, 30), 13: (16, 31), 14: (16, 31), 15: (15, 31), 16: (15, 31), 17: (15, 32), 18: (15, 32), 19: (15, 32),
         20: (15, 33), 21: (15, 33), 22: (16, 33), 23: (16, 33), 24: (15, 33), 25: (15, 34), 26: (15, 34), 27: (14, 34),
         28: (14, 34), 29: (14, 34), 30: (14, 33), 31: (14, 34), 32: (14, 35), 33: (14, 35), 34: (13, 35), 35: (13, 35),
         36: (13, 35), 37: (13, 36), 38: (13, 36), 39: (12, 36), 40: (12, 36), 41: (12, 37), 42: (12, 37), 43: (12, 37),
         44: (13, 37)}
# Moss, typed as runs (x0, x1) a row: a clump on the high top, a drip down the left, a tuft on the right ledge, and the
# hem round the foot, spilling a pixel or two onto the ground and creeping up between the stones in tufts.
MOSS_RUNS = {4: [(19, 22)], 5: [(18, 22)], 6: [(18, 20)], 7: [(17, 19)], 8: [(17, 18)], 9: [(17, 17)],
             10: [(16, 16)], 11: [(16, 16)], 31: [(33, 34)], 32: [(34, 35)],
             37: [(13, 13), (36, 36)], 38: [(13, 14), (35, 36)], 39: [(12, 15), (20, 20), (34, 36)],
             40: [(12, 16), (19, 21), (26, 26), (33, 36)], 41: [(11, 17), (19, 22), (25, 27), (31, 37)],
             42: [(10, 22), (25, 28), (31, 38)], 43: [(10, 38)], 44: [(11, 14), (16, 32), (34, 37)]}


def _ws():
    rows = [["."] * 48 for _ in range(48)]
    for y, (x0, x1) in EDGES.items():
        for x in range(x0, x1 + 1):
            rows[y][x] = "s"
    for y, runs in MOSS_RUNS.items():
        for x0, x1 in runs:
            for x in range(x0, x1 + 1):
                rows[y][x] = "m"
    return ["".join(r) for r in rows]


WS = _ws()

# Five Muffle glyphs, 5 x 5, one stroke a pixel wide (no doubles), cut down the stone's middle (x 21-25).
GLYPHS = [
    ["..#..",
     ".#.#.",
     "#.#.#",
     ".#.#.",
     "..#.."],      # the eye
    ["#...#",
     ".#.#.",
     "..#..",
     "..#..",
     ".#..."],      # the branch
    ["..#..",
     "#...#",
     ".#.#.",
     "..#..",
     "..#.."],      # the cup
    [".##..",
     "#..#.",
     "...#.",
     "..#..",
     "..##."],      # the hook
    ["#.#.#",
     "#.#.#",
     ".###.",
     "..#..",
     ".#.#."],      # the root
]
GLYPH_X, GLYPH_Y = [20, 21, 21, 22, 22], [9, 16, 23, 30, 36]
MOTES = {(13, 9): TEAL_PALE, (34, 6): TEAL, (11, 22): TEAL, (37, 15): TEAL_PALE, (36, 29): TEAL, (10, 34): TEAL_PALE}

WS_PARTS = dict(s=(STONE, 3, 1.3, 0.5), m=(MOSSG, 1, 1.1, 0.7))


def waystone(lit, awake=False):
    rows = [list(r) for r in WS]
    if awake:
        for (x, y), _c in MOTES.items():
            rows[y][x] = "~"
    g = frame(["".join(r) for r in rows], dict(WS_PARTS, **{"~": TEAL_PALE}), "ms")
    for (x, y), c in MOTES.items():
        if awake:
            g[y][x] = c
    for i, glyph in enumerate(GLYPHS):
        gy = GLYPH_Y[i]
        on = i < lit
        cut = {(GLYPH_X[i] + x, gy + y) for y, r in enumerate(glyph) for x, ch in enumerate(r) if ch == "#"}
        first = min(cut, key=lambda p: (p[1], p[0]))
        for (x, y) in cut:                                   # the groove's lower-right lip catches the light
            lx, ly = x + 1, y + 1
            if (lx, ly) not in cut and WS[ly][lx] == "s":
                g[ly][lx] = TEAL_DEEP if on else "#9babb2"
        for (x, y) in cut:
            g[y][x] = (TEAL_PALE if (x, y) == first else TEAL) if on else "#3e3546"
    if awake:                                                # the stone's lit edge takes the glow
        for y in range(len(g)):
            for x in range(len(g[0])):
                if WS[y][x] == "s" and g[y][x] == "#c7dcd0":
                    g[y][x] = TEAL_PALE
    return g


# ================================================================ The satchel: a Muffle traveller's leather satchel
# with a strap loop, its flap held shut by a wisp of the fog's violet round a brass clasp. Frames: closed; the wisp
# thins and the flap lifts (a dark mouth under it); the flap stands up (its paler underside towards us, the clasp at
# its top); open (the flap thrown back behind, a glint inside). 24 x 24, its foot on the ground at row 22.
LEATHER = "7a3045 9e4539 cd683d e6904e fbb954"
BRASS = "9e4539 f79617 f9c22b fbff86"
SA_PARTS = dict(f=(LEATHER, 2, 1.1, 0.3), b=(LEATHER, 1, 1.0, 0.3), u=(LEATHER, 3, 0.9, 0.3), s=(LEATHER, 1, 0.6, 0.3),
                k=(BRASS, 2, 1.0, 0), e="#7a3045", d="#45293f", G="#fbff86", W="#ffffff",
                **{"~": "#a884f3", "^": "#eaaded", "v": "#905ea9"})
STRAP = [
    "........................",
    "........................",
    "........................",
    ".........ssssss.........",
    "........ss....ss........",
    ".......ss......ss.......",
    ".......s........s.......",
    ".......s........s.......",
]
BODY = [
    "....bbbbbbbbbbbbbbbb....",
    "...bbbbbbbbbbbbbbbbbb...",
    "...bbbbbbbbbbbbbbbbbb...",
    "....bbbbbbbbbbbbbbbbb...",
    ".....bbbbbbbbbbbbbbb....",
    "........................",
    "........................",
]                                                    # rows 17-23
SA_CLOSED = STRAP + [
    ".....ffffffffffffff.....",
    "....ffffffffffffffff....",
    "....ffffffffffffffff....",
    "....ffffffffffffffff....",
    "....ffffffffffffffff....",
    "....bffffffffffffffb....",
    "....bbfffffkkffffbbb....",
    "....bbbbfffkkffbbbbb....",
    "....bbbbbbbkkbbbbbbb....",
] + BODY
SA_LIFT = STRAP[:7] + [
    ".....ffffffffffffff.....",
    "....ffffffffffffffff....",
    "....ffffffffffffffff....",
    "....ffffffffffffffff....",
    "....ffffffffffffffff....",
    "....dffffffffffffffd....",
    "....bdfffffkkffffddb....",
    "....bbddfffkkffdddbb....",
    "....bbbbdddddddbbbbb....",
    "....bbbbbbbbbbbbbbbb....",
] + BODY
SA_UP = [
    "........................",
    "........................",
    ".......uuuuuuuuuu.......",
    "......uuuuukkuuuuuu.....",
    ".....uuuuuuuuuuuuuu.....",
    ".....uuuuuuuuuuuuuu.....",
    ".....uuuuuuuuuuuuuu.....",
    ".....uuuuuuuuuuuuuu.....",
    ".....uuuuuuuuuuuuuu.....",
    ".....uuuuuuuuuuuuuu.....",
    "....bbbbbbbbbbbbbbbb....",
    "....beeeeeeeeeeeeeeb....",
    "....bddddGdddddddddb....",
    "....bbddddddddddddbb....",
    "....bbbbbbbbbbbbbbbb....",
    "....bbbbbbbbbbbbbbbb....",
] + BODY[:1] + BODY
SA_OPEN = STRAP + [
    ".....ffffffffffffff.....",
    "....ffffffffffffffff....",
    "....bbbbbbbbbbbbbbbb....",
    "....beeeeeeGeeeeeeeb....",
    "....bddddGWGdddddddb....",
    "....bbdddddGddddddbb....",
    "....bbbbbbbbbbbbbbbb....",
    "....bbbbbbbbbbbbbbbb....",
] + BODY[:1] + BODY
WISP_CLOSED = {(10, 14): "~", (10, 15): "^", (10, 16): "~", (11, 17): "v", (12, 17): "~", (13, 16): "^", (13, 15): "~",
               (14, 14): "~", (15, 13): "^", (15, 12): "~", (16, 11): "v", (16, 10): "~", (17, 9): "^"}
WISP_LIFT = {(15, 9): "~", (17, 7): "^"}


def satchel(rows, wisp=None):
    rows = [list(r) for r in rows]
    for (x, y), ch in (wisp or {}).items():
        rows[y][x] = ch
    return frame(["".join(r) for r in rows], SA_PARTS, "kfub")


# ================================================================ Loose letters: six letters the Forgetting shook loose
# from words, small Muffle glyphs in 2 px strokes (a tent, a curl, a hook, a zigzag, a ring with a tail, a fork), so
# each reads as a letter, never a coin. Violet #a884f3, its down-right edges #905ea9, a #eaaded glint top left, the
# one outline round it all. 12 x 12, one shape a frame.
LETTERS = [
    ["............", ".....xx.....", "....xxxx....", "...xx..xx...", "...xx..xx...", "..xxxxxxxx..",
     "..xx....xx..", "..xx....xx..", ".xxx....xxx.", "............", "............", "............"],
    ["............", "....xxxx....", "...xxxxxx...", "..xx....xx..", "..xx..xxxx..", "..xx..xx....",
     "..xx........", "...xxxxxx...", "....xxxxx...", "............", "............", "............"],
    ["............", "...xxxxxx...", "...xxxxxx...", "......xx....", "......xx....", "......xx....",
     ".xx...xx....", ".xxx.xxx....", "..xxxxx.....", "............", "............", "............"],
    ["............", "..xxxxxxx...", "..xxxxxxx...", ".......xx...", ".....xxx....", "....xxx.....",
     "...xx.......", "...xxxxxxx..", "...xxxxxxx..", "............", "............", "............"],
    ["............", "....xxxx....", "...xxxxxx...", "..xx....xx..", "..xx....xx..", "..xx....xx..",
     "...xxxxxx...", "....xxxxxx..", "........xxx.", "............", "............", "............"],
    ["............", ".xx..xx..xx.", ".xx..xx..xx.", ".xx..xx..xx.", "..xxxxxxxx..", "...xxxxxx...",
     ".....xx.....", ".....xx.....", "....xxxx....", "............", "............", "............"],
]


def letter(rows):
    rows = ["." * len(rows[0])] + rows[:-1]                       # centred: the game bobs it about its middle
    H, W = len(rows), len(rows[0])
    on = lambda x, y: 0 <= x < W and 0 <= y < H and rows[y][x] == "x"
    g = [[None] * W for _ in range(H)]
    glint = next((x, y) for y in range(H) for x in range(W) if on(x, y))
    for y in range(H):
        for x in range(W):
            if on(x, y):
                g[y][x] = "#905ea9" if not on(x + 1, y) or not on(x, y + 1) else "#a884f3"
            elif any(on(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = OUT
    gx, gy = glint
    g[gy][gx] = "#eaaded"
    return g


THINGS = {
    "waystone": [(f"waystone_{k + 1}", waystone(min(k, 5), k == 6),
                  "Waystone dormant" if k == 0 else "Waystone awake" if k == 6 else f"Waystone: {k} of 5 glyphs lit")
                 for k in range(7)],
    "satchel": [("satchel_1", satchel(SA_CLOSED, WISP_CLOSED), "Satchel closed: the fog's wisp holds the clasp"),
                ("satchel_2", satchel(SA_LIFT, WISP_LIFT), "Satchel opening: the wisp thins, the flap lifts"),
                ("satchel_3", satchel(SA_UP), "Satchel opening: the flap stands up"),
                ("satchel_4", satchel(SA_OPEN), "Satchel open: the flap thrown back, a glint inside")],
    "letters": [(f"letters_{k + 1}", letter(r), f"Loose letter {k + 1} of 6") for k, r in enumerate(LETTERS)],
}


def preview(name, frames, scale=4):
    from PIL import Image
    W, H = len(frames[0][1][0]), len(frames[0][1])
    im = Image.new("RGBA", (len(frames) * (W + 2) * scale, H * scale), (36, 132, 96, 255))
    for k, (_n, g, _t) in enumerate(frames):
        for y, r in enumerate(g):
            for x, c in enumerate(r):
                if c:
                    rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
                    for dy in range(scale):
                        for dx in range(scale):
                            im.putpixel(((k * (W + 2) + x) * scale + dx, y * scale + dy), rgb + (255,))
    (HERE / "preview").mkdir(exist_ok=True)
    im.save(HERE / "preview" / f"{name}.png")


if __name__ == "__main__":
    for name in sys.argv[1:] or THINGS:
        fr = THINGS[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(name, fr)
