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

# Five Muffle glyphs cut down the stone's middle (x 20-26), each glyph of web/game-art/muffle/glyphs.png (the owner's
# script that looks like no real letter) cut down from 7 x 7 to 5 x 5, one stroke a pixel wide (no doubles).
GLYPHS = [
    ["..#..",
     ".#.#.",
     "#.#.#",
     ".#.#.",
     "..#.."],      # the eye (glyph 0): its ring and the dot in it
    [".#.#.",
     "#.#.#",
     "#...#",
     ".#.#.",
     "..#.."],      # the heart (glyph 4)
    ["###..",
     "#.#..",
     "#####",
     "..#.#",
     "..###"],      # the step (glyph 5): two linked boxes
    ["#...#",
     "..#..",
     ".###.",
     "..#..",
     "#...#"],      # the four crosses (glyph 7): its middle cross and the corners
    [".#.#.",
     "#...#",
     ".....",
     "#...#",
     ".#.#."],      # the broken ring (glyph 3)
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
            walls = sum((lx + dx, ly + dy) in cut for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if (lx, ly) not in cut and WS[ly][lx] == "s" and walls < 3:   # a lip never fills a glyph's hole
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
# from words. They are the Muffles' own forgotten script, copied stroke for stroke from web/game-art/muffle/glyphs.png
# (the top 7 x 7 of six of its 12 glyphs), never our letters: the owner had that script drawn so no symbol looks like a
# real letter, and the game is played in 18 languages. Violet #a884f3 strokes, #905ea9 on the side away from the light,
# a #eaaded glint on the top-left stroke, the one outline round every stroke. 12 x 12, one glyph a frame.
LETTERS = [
    ["............", "............", "....xxx.....", "...x...x....", "..x..x..x...", "..x.x.x.x...",
     "..x..x..x...", "...x...x....", "....xxx.....", "............", "............", "............"],   # the eye (glyph 0)
    ["............", "............", "...xx.xx....", "..x..x..x...", "..x.....x...", "...x...x....",
     "....x.x.....", ".....x......", ".....x......", "............", "............", "............"],   # the heart (glyph 4)
    ["............", "............", "..xxx.......", "..x.x.......", "..xxxxxxx...", "......x.x...",
     "......xxx...", "....x.......", "....x.......", "............", "............", "............"],   # the step (glyph 5)
    ["............", "............", "...x...x....", "..xxx.xxx...", "...x...x....", ".....x......",
     "...x...x....", "..xxx.xxx...", "...x...x....", "............", "............", "............"],   # the four crosses (glyph 7)
    ["............", "............", "..xxxxxxx...", "..x.....x...", "..x.xxx.x...", "..x.x.x.x...",
     "..x.x...x...", "..x.xxxxx...", "..x.........", "............", "............", "............"],   # the key (glyph 10)
    ["............", "............", "...x...x....", "..x.x.x.x...", "...x...x....", ".....x......",
     "....x.x.....", "...x...x....", "....xxx.....", "............", "............", "............"],   # the cup (glyph 11)
]


def letter(rows):
    H, W = len(rows), len(rows[0])
    on = lambda x, y: 0 <= x < W and 0 <= y < H and rows[y][x] == "x"
    pts = [(x, y) for y in range(H) for x in range(W) if on(x, y)]
    cx, cy = (min(x for x, _ in pts) + max(x for x, _ in pts)) / 2, (min(y for _, y in pts) + max(y for _, y in pts)) / 2
    g = [[None] * W for _ in range(H)]
    for x, y in pts:
        g[y][x] = "#905ea9" if (x - cx) + (y - cy) > 2 else "#a884f3"
    for y in range(H):
        for x in range(W):
            if g[y][x] is None and any(on(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[y][x] = OUT
    gx, gy = min(pts, key=lambda p: (p[1], p[0]))
    g[gy][gx] = "#eaaded"
    return g


# ================================================================ The energy shield: a bubble of the Remembered teal,
# mostly rim (the middle stays clear so the creature shows through), lit from the top left with a shine inside, and
# five Muffle glyphs riding in the rim, each in a bead of deep teal. It is light, not a thing, so like the fog's wisp it has no #2e222f ring: its
# outer edge is the deep teal #0b8a8f. 48 x 48, centred on the creature. The loop turns the glyphs one fifth of the
# way between neighbours over six frames, so frame 6 runs on into frame 1. Rise (3), pop (3) and ripple (3) too.
import math

SH_C = 23.5                                                       # the centre, between pixels: a symmetric ring
SH_GLYPHS = [[".x.", "x.x", ".x."]] * 5                           # the eye's ring (Muffle glyph 0) in every bead: the loop moves each bead
                                                                  # to the next one's place, so they must match
SH_STEPS = ["0b5e65", "0b8a8f", "0eaf9b", "30e1b9", "8ff8e2", "ffffff"]


def _lit(x, y):
    """How much this point faces the light (top left): -1 .. 1."""
    a = math.atan2(y - SH_C, x - SH_C)
    return math.cos(a - math.radians(-135))


def shield(r=21.5, turn=0.0, glyphs=True, shine=True, boost=0, gaps=None, dots=()):
    g = [[None] * 48 for _ in range(48)]
    for y in range(48):
        for x in range(48):
            d = math.hypot(x - SH_C, y - SH_C)
            ang = math.degrees(math.atan2(y - SH_C, x - SH_C)) % 360
            if gaps and any(lo <= ang < hi for lo, hi in gaps):
                continue
            k = None
            if r - 0.5 <= d < r + 0.5:
                k = 1                                               # outer edge
            elif r - 2.5 <= d < r - 0.5:
                k = 2                                               # the band
            elif r - 3.5 <= d < r - 2.5:
                k = 3                                               # the inner glow edge
            if k is None:
                continue
            lit = _lit(x, y)
            k += 1 if lit > 0.55 else (-1 if lit < -0.6 and k > 1 else 0)
            g[y][x] = "#" + SH_STEPS[max(0, min(5, k + boost))]
    if shine and r > 12:
        for t in range(200, 252, 3):                              # a short shine arc inside, top left
            rr = r - 6
            x, y = round(SH_C + rr * math.cos(math.radians(t))), round(SH_C + rr * math.sin(math.radians(t)))
            g[y][x] = "#8ff8e2"
    if glyphs:
        for k, gl in enumerate(SH_GLYPHS):
            t = math.radians(turn + k * 72 - 90)
            cx, cy = (math.floor(SH_C + (r - 1.5) * f(t) + 0.5 + 1e-6) for f in (math.cos, math.sin))
            bright = "#ffffff" if _lit(cx, cy) > 0.3 else "#8ff8e2"
            for j in range(-2, 3):                                  # a bead of deep teal the glyph sits in
                for i in range(-2, 3):
                    if abs(i) + abs(j) < 4:
                        g[cy + j][cx + i] = "#0b5e65" if abs(i) == 2 or abs(j) == 2 else "#0b8a8f"
            for j, row in enumerate(gl):
                for i, ch in enumerate(row):
                    if ch == "x":
                        g[cy - 1 + j][cx - 1 + i] = bright
    for x, y, c in dots:
        g[y][x] = c
    return g


def _sparks(r, n, seed):
    out = []
    for k in range(n):
        t = math.radians(seed + k * (360 / n))
        x, y = round(SH_C + r * math.cos(t)), round(SH_C + r * math.sin(t))
        out += [(x, y, "#ffffff"), (x + 1, y, "#8ff8e2"), (x, y + 1, "#30e1b9")]
    return out


SH_LOOP = [shield(turn=k * 12) for k in range(6)]
SH_RISE = [shield(r=9.5, glyphs=False, shine=False), shield(r=15.5, glyphs=False), shield(r=20.5, turn=0, boost=1)]
SH_POP = [shield(boost=2, glyphs=False), shield(r=22.5, glyphs=False, shine=False, boost=1,
          gaps=[(a, a + 24) for a in range(10, 360, 45)]), shield(r=22.5, glyphs=False, shine=False,
          gaps=[(0, 360)], dots=_sparks(21, 8, 30))]
SH_RIPPLE = [shield(boost=2, turn=0), shield(r=20.5, boost=1, turn=0), shield(r=21.5, turn=0)]


THINGS = {
    "waystone": [(f"waystone_{k + 1}", waystone(min(k, 5), k == 6),
                  "Waystone dormant" if k == 0 else "Waystone awake" if k == 6 else f"Waystone: {k} of 5 glyphs lit")
                 for k in range(7)],
    "satchel": [("satchel_1", satchel(SA_CLOSED, WISP_CLOSED), "Satchel closed: the fog's wisp holds the clasp"),
                ("satchel_2", satchel(SA_LIFT, WISP_LIFT), "Satchel opening: the wisp thins, the flap lifts"),
                ("satchel_3", satchel(SA_UP), "Satchel opening: the flap stands up"),
                ("satchel_4", satchel(SA_OPEN), "Satchel open: the flap thrown back, a glint inside")],
    "letters": [(f"letters_{k + 1}", letter(r), f"Loose letter {k + 1} of 6") for k, r in enumerate(LETTERS)],
    "shield": [(f"shield_{k + 1}", g, f"Energy shield loop {k + 1} of 6: the glyphs turn") for k, g in enumerate(SH_LOOP)],
    "shield_rise": [(f"shield_rise_{k + 1}", g, f"Shield rising {k + 1} of 3") for k, g in enumerate(SH_RISE)],
    "shield_pop": [(f"shield_pop_{k + 1}", g, f"Shield popping {k + 1} of 3: flash, breaks, sparks")
                   for k, g in enumerate(SH_POP)],
    "shield_ripple": [(f"shield_ripple_{k + 1}", g, f"Shield ripple {k + 1} of 3: a hit bounces off")
                      for k, g in enumerate(SH_RIPPLE)],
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
