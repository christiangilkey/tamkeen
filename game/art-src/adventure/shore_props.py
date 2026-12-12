"""Lantern bay shore's landmark, props, decals and effects (game/adventure-areas-art-brief.md section 1), drawn to
game/ART-STYLE.md by the asset chat.

Same method as props_v2.py: each picture is built here as shapes (stone blocks, an arch, posts, kelp), turned into a
part map and shaded by foes_v2.frame (Resurrect 64 only, light from the top left, flecks, one #2e222f outline outside
only), with its soft ground shadow (#2e222f at alpha 110) to the lower right. Writes plans/<name>_<n>.txt, which the
Aseprite drawing (through the MCP) must match pixel for pixel, and preview/<name>.png.

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/shore_props.py [name ...]
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from props_v2 import render, write_plan, preview, typed, DECAL_SHADOW  # noqa: E402

# Ramps, darkest first, all Resurrect 64
STONE = "3e3546 625565 7f708a 9babb2 c7dcd0"                        # the harbour's grey stone, dry above the tide
WET = "2e222f 3e3546 625565 7f708a"                                 # the same stone below the tide line
ARCH = "3e3546 625565 7f708a 9babb2 c7dcd0"
WOOD = "45293f 694f62 966c6c ab947a"                                # sea-bleached posts
KELP = "4c3e24 676633 a2a947 d5e04b"
BRASS = "6e2727 9e4539 cd683d e6904e fbb954"
IRON = "2e222f 3e3546 625565"
MORTAR, ALGAE, ALGAE2 = "#3e3546", "#374e4a", "#547e64"
BARN, BARN2 = "#c7dcd0", "#9babb2"


def _h(x, y, k=0):
    """A small fixed hash 0..99 for jitter (the same picture every run)."""
    n = (x * 374761393 + y * 668265263 + k * 2246822519) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n >> 8) % 100


# ================================================================ prop_old_harbour: 64 x 80, footprint 4, 1 frame.
# The drowned Old Harbour's gate: a stone arch, its right half broken off and the right pillar snapped low; the
# empty lantern cage still hangs from the keystone on its chain (the fog took the light; its glass washed up on the
# sand). Rotted pier posts in front, kelp draped over everything, a green tide line and barnacles low down. Its feet
# on row 75, the shadow below to the right.
FOOT = 75
TIDE = 61


def old_harbour():
    W, H = 64, 80
    g = [["."] * W for _ in range(H)]
    fixed = {}

    def put(x, y, ch):
        if 0 <= x < W and 0 <= y < H:
            g[y][x] = ch

    # --- left pillar: blocks a little uneven, a foot that spreads, leaning a hair to the right as it rises
    for y in range(30, FOOT + 1):
        lean = (FOOT - y) // 22
        a = 8 + lean - (y > 69) - (y > 73) + (_h(1, y // 5) < 20)
        b = 20 + lean + (y > 70) + (_h(2, y // 5) < 25)
        for x in range(a, b + 1):
            put(x, y, "w" if y >= TIDE else "S")
    for y in range(26, 31):                                          # the capital: a wider, worn slab
        a = 6 + (y == 26) * 2 + (y == 27)
        b = 23 - (y == 26) * 2 - (_h(3, y) < 30)
        for x in range(a, b + 1):
            put(x, y, "S")
    # --- the arch: voussoirs round (35, 30), broken off past ~60 degrees from the top
    cx, cy, R, r = 35.0, 30.0, 22.0, 14.5
    for y in range(4, 31):
        for x in range(10, 60):
            d = math.hypot(x - cx, y - cy)
            ang = math.degrees(math.atan2(cy - y, x - cx))             # 180 = left foot, 90 = the top
            blk = int((180 - ang) // 15)                              # which voussoir (15 degrees each)
            out = R + (blk % 2) - (blk % 3 == 2)                       # the blocks' backs stick out unevenly
            if r - (blk % 2 == 0) * 0.5 <= d <= out and y <= 30 and ang >= 52 + (_h(x, y, 7) % 9):
                put(x, y, "A")
    # the broken end: a few loose teeth and a crack
    for x, y in ((47, 13), (48, 14), (48, 15)):
        put(x, y, "A")
    # --- right pillar, snapped low: a jagged top
    tops = [44, 42, 41, 43, 45, 44, 42, 40, 41, 44, 46, 47, 47]
    for i, x in enumerate(range(48, 61)):
        for y in range(tops[i], FOOT + 1):
            if x == 60 and y < 50:
                continue
            put(x + (y > 70), y, "v" if y >= TIDE else "R")
    for y in range(71, FOOT + 1):
        put(47 - (y > 73), y, "v")
    # --- the fallen keystone half-buried in front of the right pillar
    for y in range(70, FOOT + 1):
        for x in range(40 - (y > 72), 47 - (y < 72)):
            put(x, y, "B")
    # --- pier posts in front, rotted tops
    for x0, top, wide in ((26, 55, 3), (32, 60, 3), (21, 63, 2)):
        for y in range(top, FOOT + 1):
            for x in range(x0, x0 + wide):
                if y == top and x == x0 + wide - 1:
                    continue                                          # the rotted corner
                put(x, y, "P")
    for x in range(24, 33):                                          # a plank, slipped down between two posts
        y = 58 + (x - 24) // 3
        put(x, y, "Q")
        put(x, y + 1, "Q")
    # --- the chain and the empty lantern cage from the keystone
    for y in range(16, 24):
        put(35 + (y % 2), y, "I")
    put(35, 24, "I"); put(36, 24, "I")
    for y in range(25, 36):                                          # the cage: a hood, four bars, a base
        for x in range(31, 41):
            hood = y <= 26 and 32 <= x <= 39 and not (y == 25 and x in (32, 39))
            bar = 27 <= y <= 33 and x in (32, 35, 36, 39)
            base = y >= 34 and 31 <= x <= 40 and not (y == 35 and x in (31, 40))
            if hood or bar or base:
                put(x, y, "L")
            elif 27 <= y <= 33 and 33 <= x <= 38:
                put(x, y, "E")                                        # the empty dark inside (the light is gone)
    # --- kelp: draped over the capital and the arch's inner edge, hanging off the posts and the broken pillar
    drapes = [(7, 26, 5), (9, 26, 8), (12, 26, 3), (19, 26, 6), (22, 26, 4), (23, 21, 7), (26, 17, 5), (44, 17, 6),
              (46, 19, 4), (49, 41, 6), (52, 40, 3), (56, 42, 8), (59, 47, 5), (26, 55, 6), (27, 55, 4),
              (33, 60, 5), (21, 63, 3)]
    for x, y, n in drapes:
        for k in range(n):
            put(x + (k > 3 and _h(x, k) < 40), y + k, "K")
    # --- loose stones, mortar lines, the tide line, barnacles, a glint of sea glass
    rows = ["".join(r) for r in g]
    for y in range(H):
        for x in range(W):
            ch = rows[y][x]
            if ch in "SwRv":
                course = (y - 30) % 7 == 0 if y >= 30 else False       # block courses
                joint = (x + (y // 7) * 5) % 9 == 0
                if course or (joint and (y - 30) % 7 != 0):
                    fixed[(x, y)] = MORTAR if ch in "SR" else "#2e222f"
            if ch == "A":
                ang = math.degrees(math.atan2(cy - y, x - cx))
                d = math.hypot(x - cx, y - cy)
                into = (180 - ang) % 15 * math.pi / 180 * d             # px from this block's start along the arc
                if into < 1.0:
                    fixed[(x, y)] = MORTAR                            # the joints between voussoirs
                elif into < 2.2 and d > R - 2.5:
                    fixed[(x, y)] = "#c7dcd0" if ang > 110 else "#9babb2"  # each block's lit upper corner
                elif d < r + 1.2 and ang < 150:
                    fixed[(x, y)] = "#625565"                          # the soffit, in its own shade
    for x in range(5, 62):
        for y, c in ((TIDE - 1, ALGAE2), (TIDE, ALGAE)):
            if rows[y][x] in "SwRvB" and _h(x, y, 3) < 85:
                fixed[(x, y)] = c
    for x, y in ((10, 66), (11, 67), (13, 64), (17, 70), (18, 69), (9, 72), (15, 73), (51, 64), (52, 65), (55, 68),
                 (57, 63), (50, 72), (54, 73), (42, 71)):
        if rows[y][x] != ".":
            fixed[(x, y)] = BARN if _h(x, y, 5) < 60 else BARN2
    for x, y in ((44, 74), (12, 74)):
        fixed[(x, y)] = "#30e1b9"                                     # sea glass caught at the foot
    fixed[(34, 31)] = "#8ff8e2"                                       # one shard left in the cage
    fixed[(33, 30)] = "#0eaf9b"
    parts = dict(S=(STONE, 2, 1.1, 0.6), w=(WET, 2, 1.0, 0.6), A=(ARCH, 2, 1.1, 0.6), R=(STONE, 2, 1.0, 0.6),
                 v=(WET, 2, 1.0, 0.6), B=(WET, 2, 1.2, 0.6), P=(WOOD, 2, 1.0, 0.5), Q=(WOOD, 2, 0.8, 0.5),
                 K=(KELP, 1, 0.8, 0.5), I=(IRON, 1, 0.6, 0), L=(BRASS, 2, 0.9, 0.4), E="#323353")
    return render((g, fixed, (37.0, 77.0, 28.0, 2.6)), parts, "KLIEPQBARSvw")


# ================================================================ the shore's props (brief section 1). Each cell keeps
# its feet near the bottom with its own soft shadow below to the right, like the props it stands among.
ROCK = "2e222f 3e3546 625565 7f708a 9babb2"                         # black wreck-rock, wet
BLEACH = "694f62 966c6c ab947a c7dcd0"                              # driftwood, bleached by sun and salt
ROPE = "7a3045 9e4539 cd683d e6904e"                                # hemp rope, tarred brown
HULL = "323353 0b5e65 0b8a8f 0eaf9b"                                # the boats' old teal paint
NETC = ("#966c6c", "#ab947a")
GLINT, BARN_D = "#c7dcd0", "#9babb2"
DROP = ("#ffffff", "#c7dcd0")                                       # a gull's droppings on its perch


def canvas(W, H):
    return [["."] * W for _ in range(H)], {}


def putter(g):
    H, W = len(g), len(g[0])

    def put(x, y, ch):
        if 0 <= x < W and 0 <= y < H:
            g[y][x] = ch
    return put


def line(put, a, b, ch):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(n + 1):
        put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), ch)


def blob(put, top, x0, bot, ch):
    """A silhouette from its top edge: top[i] is the first row of column x0 + i, down to bot."""
    for i, t in enumerate(top):
        for y in range(t, bot + 1):
            put(x0 + i, y, ch)


def droppings(fixed, g, pts):
    for k, (x, y) in enumerate(pts):
        if g[y][x] != ".":
            fixed[(x, y)] = DROP[k % 2]


def barnacles(fixed, g, pts):
    for k, (x, y) in enumerate(pts):
        if g[y][x] != ".":
            fixed[(x, y)] = GLINT if k % 3 else BARN_D


def tide(fixed, g, y, chars, x0=0, x1=None):
    x1 = len(g[0]) if x1 is None else x1
    for x in range(x0, x1):
        if g[y][x] in chars:
            fixed[(x, y)] = ALGAE2
        if y + 1 < len(g) and g[y + 1][x] in chars:
            fixed[(x, y + 1)] = ALGAE


# --- prop_mooring_post: 16 x 32. A sea-bleached oak post with an iron cap, a hemp rope wound round it with a slack
# loop and a frayed end, a green tide line and barnacles low down; the gulls' perch (droppings, a feather at its foot).
def mooring_post():
    g, fixed = canvas(16, 32)
    put = putter(g)
    for y in range(5, 29):
        a, b = 5 - (y >= 26) - (y >= 28), 10 + (y >= 27)
        if y == 5:
            a, b = 6, 9
        for x in range(a, b + 1):
            put(x, y, "P")
    for x in range(5, 11):
        put(x, 7, "I"); put(x, 8, "I")
    for y in (14, 15):
        for x in range(4, 12):
            put(x, y, "r")
    for k in range(8):                                                # the mooring line, off to a boat
        put(12 + k // 3, 15 + k, "r")
    for x in range(4, 12):
        for y in (14, 15):
            if (x + y) % 3 == 0:
                fixed[(x, y)] = "#7a3045"                             # the twist of the strands
    for x, y in ((6, 7), (9, 8), (7, 8)):
        fixed[(x, y)] = "#9e4539"                                     # rust on the cap
    for x, y in ((7, 11), (8, 18), (6, 22), (9, 24), (7, 19), (8, 12)):
        fixed[(x, y)] = "#694f62"                                     # cracks in the grain
    droppings(fixed, g, [(7, 5), (8, 5), (8, 6), (9, 6), (8, 9), (8, 10)])
    tide(fixed, g, 22, "P")
    barnacles(fixed, g, [(5, 25), (6, 26), (10, 24), (9, 26), (4, 27), (7, 27), (10, 27)])
    for x, y in ((12, 27), (13, 27), (14, 26)):
        put(x, y, "f")                                                # a grey gull feather on the sand
    parts = dict(P=(BLEACH, 2, 1.0, 0.6), I=(IRON, 1, 0.6, 0), r=(ROPE, 2, 0.6, 0.3), f=(BLEACH, 3, 0.3, 0))
    return render((g, fixed, (9.0, 29.6, 6.0, 1.6)), parts, "frIP")


# --- prop_harbour_stump: 16 x 32. What is left of a harbour bollard: a squat stump of cut stone, its top broken, an
# iron mooring ring rusting on its face, kelp thrown over it, droppings where the gulls stand.
def harbour_stump():
    g, fixed = canvas(16, 32)
    put = putter(g)
    blob(put, [21, 19, 17, 16, 16, 17, 18, 17, 16, 17, 19, 21], 2, 28, "S")
    for x in (1, 14):
        put(x, 27, "S"); put(x, 28, "S")
    for x, y in ((9, 21), (10, 21), (8, 22), (11, 22), (8, 23), (11, 23), (9, 24), (10, 24)):
        put(x, y, "O")                                                # the iron mooring ring, hanging off its staple
    put(9, 20, "O"); put(10, 20, "O")
    rows = ["".join(r) for r in g]
    for y in range(32):
        for x in range(16):
            if rows[y][x] == "S" and (y in (20, 26) or (y < 26 and x == 5 and y > 20) or (y > 26 and x == 9)):
                fixed[(x, y)] = MORTAR
    for x, y in ((9, 22), (10, 22), (9, 23), (10, 23)):
        fixed[(x, y)] = "#3e3546"                                     # stone seen through the ring
    fixed[(11, 23)] = "#9e4539"; fixed[(8, 22)] = "#9e4539"           # rust
    for x, y, n in ((3, 19, 5), (4, 17, 3), (5, 16, 2), (12, 18, 6), (11, 17, 2)):
        for k in range(n):
            put(x - (k > 2), y + k, "K")
    droppings(fixed, g, [(7, 17), (8, 17), (8, 18), (5, 18), (10, 18)])
    tide(fixed, g, 24, "S", 0, 5)
    tide(fixed, g, 24, "S", 11, 16)
    barnacles(fixed, g, [(3, 26), (4, 27), (12, 26), (11, 28), (13, 27), (2, 25)])
    parts = dict(S=(STONE, 2, 1.1, 0.6), O=(IRON, 1, 0.6, 0), K=(KELP, 1, 0.8, 0.5))
    return render((g, fixed, (8.6, 29.6, 7.4, 1.6)), parts, "KOS")


# --- prop_wreck_rock: 32 x 32, 2 looks. The black wreck-rocks of the flats: a lumped boulder with a smaller one
# leaning on it (look 1), and a low shelf holding a rock pool, mussels on its rim (look 2). Wet glints on the lit
# tops, barnacles and kelp low down.
def wreck_rock(look):
    g, fixed = canvas(32, 32)
    put = putter(g)
    if look == 0:
        blob(put, [24, 20, 16, 13, 11, 10, 9, 9, 8, 8, 9, 10, 10, 11, 13, 14, 15, 17, 18, 20, 23], 3, 28, "K")
        blob(put, [24, 21, 19, 18, 17, 17, 18, 19, 21, 23, 26], 19, 28, "k")
        glints = [(8, 11), (9, 10), (11, 9), (12, 9), (7, 13), (21, 18), (22, 17), (23, 17), (6, 15), (14, 10)]
        cracks = [(13, 14), (14, 15), (14, 16), (15, 17), (9, 18), (10, 19), (24, 22), (25, 23)]
        kelp = [(4, 22, 6), (5, 21, 4), (17, 14, 5), (18, 15, 3), (27, 22, 5)]
    else:                                                             # a low shelf of rock, a pool on top
        blob(put, [25, 21, 18, 16, 15, 14, 14, 13, 13, 13, 13, 13, 13, 13, 14, 14, 13, 14, 15, 16, 17, 19, 21, 24],
             4, 28, "K")
        blob(put, [25, 23, 22, 22, 23, 25], 23, 28, "k")
        for x in range(9, 19):
            put(x, 13, "w")                                           # the pool's surface, seen nearly edge on
        for x in range(10, 18):
            put(x, 14, "w")
        glints = [(7, 16), (8, 15), (6, 18), (20, 15), (21, 16), (24, 22), (25, 22)]
        cracks = [(13, 18), (13, 19), (14, 20), (9, 22), (10, 23), (19, 21), (20, 22)]
        kelp = [(5, 23, 4), (19, 14, 4), (20, 14, 3), (27, 23, 4)]
        for x, y, c in ((11, 13, "#8ff8e2"), (12, 13, "#30e1b9"), (15, 14, "#0eaf9b")):
            fixed[(x, y)] = c                                         # the evening sky in the pool
        for x, y in ((18, 15), (19, 16), (17, 15)):
            fixed[(x, y)] = "#323353"                                 # mussels on the rim
    rows = ["".join(r) for r in g]
    for x, y in glints:
        if rows[y][x] in "Kk":
            fixed[(x, y)] = GLINT if (x + y) % 2 else BARN_D
    for x, y in cracks:
        if rows[y][x] in "Kk":
            fixed[(x, y)] = "#2e222f"
    for x, y, n in kelp:
        for k in range(n):
            put(x + (k > 2 and (x + k) % 2), y + k, "g")
    rows = ["".join(r) for r in g]
    barnacles(fixed, g, [(x, y) for x, y in ((5, 25), (6, 27), (10, 24), (12, 27), (15, 22), (21, 26), (23, 24),
                                             (26, 27), (17, 25), (9, 21)) if rows[y][x] in "Kk"])
    parts = dict(K=(ROCK, 1, 1.3, 0.7), k=(ROCK, 1, 1.2, 0.7), w=("0b5e65 0b8a8f 0eaf9b", 1, 0.5, 0),
                 g=(KELP, 1, 0.8, 0.5))
    return render((g, fixed, (17.0, 29.4, 14.0, 2.0)), parts, "gwkK")


# --- prop_net_pole: 16 x 48. A tall drying pole with a crossbar lashed near the top, an old net hung over it in
# two drapes, cork floats along its hem; the gulls sit on the bar (droppings down the pole).
def net_pole():
    g, fixed = canvas(16, 48)
    put = putter(g)
    for y in range(3, 45):
        for x in (7, 8):
            put(x, y, "P")
        if y >= 42:
            put(6, y, "P"); put(9, y, "P")
    put(6, 44, "P"); put(9, 43, "P")
    for x in range(1, 15):
        put(x, 7, "Q"); put(x, 8, "Q")
    put(0, 8, "Q"); put(15, 7, "Q")
    for x, y in ((6, 6), (9, 6), (6, 9), (9, 9), (6, 10)):
        put(x, y, "r")                                                # the lashing
    hem = {}                                                          # the net: a mesh under the bar, both sides
    for side, (xa, xb, low) in enumerate(((1, 6, 26), (9, 14, 20))):
        for x in range(xa, xb + 1):
            bottom = low - abs(x - (xa + xb) / 2) * (1.2 if side == 0 else 0.9)
            bottom = round(bottom + (x % 2))
            hem[x] = bottom
            for y in range(9, bottom + 1):
                if (x + y) % 5 == 0 or (x - y) % 5 == 0:
                    put(x, y, "n")
    for x, y in hem.items():
        put(x, y + 1, "n")
    for x in (2, 5, 11, 13):
        put(x, hem[x] + 2, "c"); put(x + 1, hem[x] + 2, "c"); put(x, hem[x] + 3, "c"); put(x + 1, hem[x] + 3, "c")
    for k, (x, y) in enumerate(((4, 6), (5, 6), (11, 6), (12, 6), (8, 10), (8, 11), (7, 14), (8, 13))):
        if g[y][x] in "PQ":
            fixed[(x, y)] = DROP[k % 2]
    for x, y in ((4, 6), (5, 6), (11, 6), (12, 6)):
        if g[y][x] == ".":
            put(x, y, "d")
    tide(fixed, g, 36, "P")
    barnacles(fixed, g, [(7, 40), (8, 42), (6, 43), (9, 44)])
    rows = ["".join(r) for r in g]
    for (x, y) in [(x, y) for y in range(48) for x in range(16) if rows[y][x] == "n"]:
        fixed[(x, y)] = NETC[(x + y) % 2]
    parts = dict(P=(WOOD, 2, 0.9, 0.5), Q=(WOOD, 2, 0.8, 0.5), r=(ROPE, 2, 0.5, 0), c=(BRASS, 2, 0.6, 0),
                 n="#694f62", d=("c7dcd0 ffffff", 0, 0.3, 0))
    return render((g, fixed, (9.0, 45.6, 6.0, 1.6)), parts, "cdrnQP")


# --- prop_lobster_pot: 16 x 16, 2 looks. A slatted wooden creel with a net end and a rope to a cork float (look
# 1); one tipped on its side, its door open and a slat sprung, kelp caught in it (look 2).
def lobster_pot(look):
    g, fixed = canvas(16, 16)
    put = putter(g)
    if look == 0:
        tops = [11, 8, 7, 6, 6, 6, 6, 6, 7, 8, 11]
        blob(put, tops, 2, 13, "L")
        for x in range(2, 13):
            for y in range(tops[x - 2], 14):
                if x in (4, 7, 10) or y in (10, 13):
                    fixed[(x, y)] = "#45293f"                        # the slats' gaps and the base board
                elif (x + y) % 2 and 7 <= y <= 9 and 5 <= x <= 9:
                    fixed[(x, y)] = "#2e222f"                        # dark inside, seen between the slats
        for x, y in ((6, 8), (8, 8), (7, 9)):
            fixed[(x, y)] = "#694f62"                                # the net funnel at the end
        for x, y in ((12, 7), (13, 6), (14, 6), (14, 7)):
            put(x, y, "r")
        put(14, 8, "c"); put(15, 8, "c"); put(14, 9, "c"); put(15, 9, "c")
    else:
        tops = [13, 10, 9, 8, 8, 8, 9, 9, 10, 12]
        blob(put, tops, 2, 13, "L")
        for x in range(2, 12):
            for y in range(tops[x - 2], 14):
                if y in (10, 13) or x == 2:
                    fixed[(x, y)] = "#45293f"
        for x, y in ((6, 10), (7, 10), (6, 11), (7, 11), (8, 11), (6, 12), (7, 12)):
            fixed[(x, y)] = "#2e222f"                                # the door hangs open: dark inside
        for x, y in ((12, 9), (13, 8), (13, 7), (14, 6)):
            put(x, y, "L")                                           # a sprung slat
        for x, y in ((3, 7), (3, 6), (4, 5), (9, 7), (10, 6), (10, 5)):
            put(x, y, "g")
    parts = dict(L=(WOOD, 2, 0.9, 0.5), r=(ROPE, 2, 0.5, 0), c=(BRASS, 2, 0.6, 0), g=(KELP, 1, 0.6, 0.5))
    return render((g, fixed, (8.5, 14.4, 7.0, 1.4)), parts, "crgL")


# --- prop_rowboat: 48 x 32, 2 looks. A beached rowboat, its old teal paint flaking to bare wood, plank seats and
# an oar (look 1); the same boat turned over on the sand, a dark gap under its gunwale, barnacles on the hull
# (look 2).
def rowboat(look):
    g, fixed = canvas(48, 32)
    put = putter(g)
    if look == 0:
        for x in range(4, 44):
            t = (x - 4) / 39
            rim = round(15 - 5 * (t - 0.45) ** 2 * 4 + (3 if x > 38 else 0) * (x - 38) / 6 * 0 - (2 if x > 40 else 0))
            keel = round(26 - 6 * abs(t - 0.5) ** 2 * 4)
            for y in range(rim, keel + 1):
                put(x, y, "H")
            if x < 41:
                put(x, rim - 1, "G")                                 # the gunwale
        for x, y in ((44, 12), (45, 11), (44, 11), (43, 11)):
            put(x, y, "G")                                           # the bow's stem post
        for x in range(10, 40):                                      # inside: the far side's planks seen over the rim
            pass
        for xs in ((13, 16), (24, 27), (34, 36)):
            for x in range(*xs):
                put(x, 12, "s"); put(x, 13, "s")
        for k in range(26):                                          # an oar resting across the seats
            put(9 + k, 10 + k // 9, "o")
        for x, y in ((35, 13), (36, 13), (37, 13), (36, 14), (37, 14), (38, 14)):
            put(x, y, "o")                                           # its blade
        plank = lambda y: y in (18, 22)
        for y in range(32):
            for x in range(48):
                if g[y][x] == "H":
                    if plank(y):
                        fixed[(x, y)] = "#323353"
                    elif ((x * 7 + y * 13) % 41) < 2 and y > 15 and x % 9 < 4:
                        fixed[(x, y)] = "#966c6c"                    # paint flaked to bare wood
        for x in (14, 15, 22, 30, 31):
            if g[24][x] == "H":
                fixed[(x, 24)] = GLINT
    else:
        for x in range(3, 45):
            t = (x - 3) / 41
            top = round(11 + 7 * ((t - 0.5) * 2) ** 2)
            for y in range(top, 26):
                put(x, y, "H")
            put(x, 26, "G")
        for x in range(8, 40):
            put(x, 27, "u")                                          # the dark gap under the gunwale
        for x in range(4, 44):
            for y in range(32):
                if g[y][x] == "H" and y in (15, 20):
                    fixed[(x, y)] = "#323353"
                elif g[y][x] == "H" and ((x * 5 + y * 11) % 37) < 2 and x % 8 < 3:
                    fixed[(x, y)] = "#966c6c"
        barnacles(fixed, g, [(x, y) for x, y in ((12, 22), (13, 23), (20, 24), (28, 23), (35, 22), (36, 24),
                                                 (16, 25), (31, 25))])
        for x in range(21, 27):
            if g[12][x] == "H":
                fixed[(x, 12)] = "#45293f"                           # the keel line along the top
        for k, (x, y) in enumerate(((22, 11), (25, 11))):
            fixed[(x, y)] = DROP[k % 2]
    parts = dict(H=(HULL, 2, 1.0, 0.12), G=(WOOD, 2, 0.6, 0.3), s=(WOOD, 2, 0.5, 0.3), o=(BLEACH, 2, 0.5, 0.2),
                 u="#2e222f")
    return render((g, fixed, (24.0, 28.6, 21.0, 2.2)), parts, "osGuH")


# --- prop_driftwood_arch: 32 x 32. Two bleached driftwood trunks leaned into an arch, their root ends on the sand,
# a broken branch and a strand of net with shells tied on it hanging from the top.
def driftwood_arch():
    g, fixed = canvas(32, 32)
    put = putter(g)
    for k in range(29):                                              # the left trunk: root on the sand, top at right
        t = k / 28
        x = round(3 + 15 * t + 2 * math.sin(t * 3.1))
        y = round(28 - 22 * t)
        w = 4 if t < 0.35 else 3 if t < 0.75 else 2
        for d in range(w):
            put(x + d - 1, y, "A")
    for k in range(25):                                              # the right trunk, leaning in under it
        t = k / 24
        x = round(28 - 13 * t - 1.5 * math.sin(t * 3.0))
        y = round(28 - 19 * t)
        w = 3 if t < 0.6 else 2
        for d in range(w):
            put(x - d + 1, y, "B")
    for x, y in ((2, 27), (3, 27), (2, 28), (3, 28), (1, 28), (28, 27), (29, 28), (30, 28)):
        put(x, y, "A" if x < 16 else "B")                            # the root ends
    for x, y in ((19, 5), (20, 4), (21, 3), (22, 3), (12, 13), (11, 12), (10, 12)):
        put(x, y, "A")                                               # broken branches
    for k in range(9):                                               # a strand of net hanging from the top
        put(17 + (k % 2), 10 + k, "n")
    for x, y in ((17, 13), (18, 16), (17, 19)):
        put(x, y, "e")                                               # shells tied on it
    rows = ["".join(r) for r in g]
    for (x, y) in [(x, y) for y in range(32) for x in range(32) if rows[y][x] in "AB"]:
        if (x * 3 + y * 7) % 11 == 0:
            fixed[(x, y)] = "#694f62"                                # the grain's cracks
    parts = dict(A=(BLEACH, 2, 1.0, 0.5), B=(BLEACH, 2, 0.9, 0.5), n="#694f62", e=("cf657f ed8099 fca790", 1, 0.3, 0))
    return render((g, fixed, (16.0, 29.6, 14.0, 1.8)), parts, "enAB")


# --- prop_gull_nest: 16 x 16. A Fog-gull's nest: a ring of driftwood twigs, kelp and an orange rope end, two
# speckled eggs and a shard of sea glass it found shining in it.
def gull_nest():
    g, fixed = canvas(16, 16)
    put = putter(g)
    blob(put, [12, 10, 9, 9, 10, 10, 10, 10, 9, 9, 10, 12], 2, 13, "N")
    for x, y in ((6, 8), (7, 7), (8, 7), (6, 9), (7, 9), (8, 9), (9, 8), (9, 9)):
        put(x, y, "E")                                               # the eggs, in the hollow
    put(10, 9, "E"); put(10, 8, "E"); put(11, 9, "E")
    for x, y in ((3, 9), (2, 9), (12, 8), (13, 8), (14, 7)):
        put(x, y, "N")                                               # twigs sticking out
    for x, y in ((4, 11), (5, 12), (10, 12), (11, 11)):
        fixed[(x, y)] = "#cd683d"                                    # a bit of orange rope woven in
    for x, y in ((3, 12), (7, 12), (9, 11)):
        fixed[(x, y)] = "#676633"                                    # kelp
    for x, y in ((7, 8), (10, 9)):
        fixed[(x, y)] = "#7f708a"                                    # speckles
    fixed[(12, 10)] = "#30e1b9"; fixed[(13, 10)] = "#8ff8e2"         # the sea glass
    rows = ["".join(r) for r in g]
    for (x, y) in [(x, y) for y in range(16) for x in range(16) if rows[y][x] == "N" and (x + 2 * y) % 4 == 0]:
        fixed.setdefault((x, y), "#45293f")
    parts = dict(N=(BLEACH, 1, 0.9, 0.6), E=("9babb2 c7dcd0 ffffff", 1, 0.8, 0))
    return render((g, fixed, (8.5, 14.4, 7.0, 1.4)), parts, "EN")


# ================================================================ Decals: 16 x 16 cells, 4 variants each, flat on the
# sand, never blocking. Like the Willow decals: tiny, no outline, a 1 px shadow (#2e222f at alpha 100) to the lower
# right, light from the top left. Typed pixel for pixel.
GLASS_KEY = dict(W="#ffffff", G="#165a4c", g="#239063", h="#91db69", T="#0b5e65", t="#0b8a8f", u="#30e1b9",
                 B="#484a77", b="#4d65b4", c="#4d9be6", R="#9e4539", r="#cd683d", o="#e6904e",
                 F="#9babb2", f="#c7dcd0", w="#ffffff", S=DECAL_SHADOW)
SEA_GLASS = [                                       # tumbled glass: green, teal, blue, brown and frosted white
    ["................", "................", "................", "..........Wu....", ".........uttT...",
     "..........TTS...", "................", "...Wh...........", "..hggG..........", "...GGS..........",
     "...........wf...", "...........fFS..", "................", "................", "................",
     "................"],
    ["................", "................", "................", "................", "....Wc..........",
     "...cbbB.........", "....BBS.........", "................", "................", "................",
     "..........or....", "..........rRS...", "........fS......", "................", "................",
     "................"],
    ["................", "................", "......hG........", ".......S........", "................",
     "............uT..", ".............S..", "................", "................", "..oR............",
     "...S............", "........cB......", ".........S......", ".............w..", ".............S..",
     "................"],
    ["................", "................", "................", "................", "................",
     ".....Wuut.......", "....uttTTS......", "....tTS.........", ".....S..........", "................",
     "................", "..........hG....", "...........S....", "................", "................",
     "................"],
]
LANTERN_KEY = dict(y="#fbb954", o="#e6904e", r="#cd683d", R="#9e4539", D="#6e2727", k="#3e3546", K="#2e222f",
                   a="#f9c22b", L="#fbff86", S=DECAL_SHADOW)
BROKEN_LANTERN = [                                  # the lanterns the fog put out, smashed on the sand
    ["................", "................", "................", "................", "................",
     "....yo..........", "...yorrrrrrR....", "...or.aRa..RD...", "...rR..R.a.RD...", "....RRRRRRRDS...",
     "....SSSSSSSS....", "................", "..........La....", "...........S....", "................",
     "................"],                         # a lantern on its side, the cage bent, glass bits inside
    ["................", "................", "................", "................", ".....ryyo.......",
     "....r....R......", "....R....D......", "....S....S......", "................", "................",
     "..........La....", "..........aS....", "...La...........", "....S...........", "................",
     "................"],                         # its brass handle and two shards of amber glass
    ["................", "................", "................", "................", "................",
     ".......y........", "......yoR.......", ".....yorrR......", "....yorrrRD.....", "....kkkkkkkS....",
     "....SSSSSSSS....", "................", ".........rR.....", "..........SRR...", "............SS..",
     "................"],                         # the cap, knob up, and a bent cage bar
    ["................", "................", "................", "...La...........", "....aS..........",
     "................", "................", ".........kkK....", "..........SSS...", "................",
     "..La............", "...S............", "...........L....", "...........aS...", ".......r........",
     "................"],                         # scattered shards, a piece of the iron frame, a rivet
]
MOUND_KEY = dict(l="#fdcbb0", m="#ab947a", d="#966c6c", e="#694f62", h="#625565", H="#3e3546", c="#c7dcd0", w="#ffffff",
                 F="#9babb2", S=DECAL_SHADOW)
SAND_MOUND = [                                      # where a Lampshell has dug in
    ["................", "................", "................", "................", "................",
     "................", "......llm.......", ".....llhHm......", "....llllmmd.....", "....lmmmmddS....",
     ".....eeeeeSS....", "......SSSS......", "................", "................", "................",
     "................"],                         # a round mound with its breathing hole
    ["................", "................", "................", "................", "................",
     "................", "................", "................", ".......lll......", ".....lllhmmd....",
     ".e..lmmmmmddS...", ".....eeeeeSS....", "................", "................", "................",
     "................"],                         # a long low one, a dent where it dragged in
    ["................", "................", "................", "...lm...........", "..llmd..........",
     "...eeS..........", "................", "................", "................", ".........lm.....",
     "........lhHd....", "........ddeeS...", ".........SSS....", "................", "................",
     "................"],                         # a small one and a bigger one
    ["................", "................", "................", "................", "................",
     "................", ".......wc.......", "......lcFm......", ".....lllmmd.....", "....llmmmmddS...",
     ".....eeeeeeSS...", "......SSSSS.....", "................", "................", "................",
     "................"],                         # the tip of a pale shell peeking out
]


# ================================================================ Effects (web/game-art/adventure/fx/), like fx_v2.py:
# no outline, a few fixed see-through steps (80 b0 60 40). Plans plans/fx_<name>_<n>.txt.
def fx_blank(W, H):
    return [[None] * W for _ in range(H)]


def gull_shadow():
    """32 x 16: a gull gliding, seen from above: head up, wings bent at the wrist and swept back to pointed tips.
    Solid #2e222f (the game draws it at 30%); the wing tips fade."""
    g, C, E = fx_blank(32, 16), "#2e222f", "#2e222f80"
    for y in range(4, 11):
        for x in range(14, 18):
            g[y][x] = C
    g[3][15] = g[3][16] = C                                          # head
    for x in range(14, 18):
        g[11][x] = C                                                 # tail fan
    g[12][15] = g[12][16] = E
    for d in range(13):
        if d <= 5:
            lead, trail = (4 if d >= 4 else 5), (8 if d <= 2 else 7)
        else:
            lead, trail = round(4 + (d - 5) * 0.6), round(7 + (d - 5) * 0.35)
        for y in range(lead, trail + 1):
            c = E if d >= 11 or (d >= 9 and y == lead) else C
            g[y][13 - d] = c
            g[y][18 + d] = c
    return g


def lamp_glow(f):
    """32 x 32, 4 frames: a warm halo round a relit lamp, #f9c22b at the heart to #e6904e, see-through and fading to
    nothing at the edge; the rings breathe in and out a little, and their edges shimmer, for a slow flicker."""
    g = fx_blank(32, 32)
    grow = [0.0, 0.7, 1.1, 0.5][f]
    bands = [(6.0, "#f9c22bb0"), (8.5, "#f9c22b80"), (11.0, "#e6904e60"), (13.5, "#e6904e40")]
    for y in range(32):
        for x in range(32):
            d = math.hypot(x + 0.5 - 16, y + 0.5 - 16)
            for r, c in bands:
                edge = r + grow
                if d < edge - 0.5 or (d < edge + 0.5 and _h(x, y, f) < 50):
                    g[y][x] = c
                    break
    return g


def tide_foam(f):
    """16 x 16, 4 frames, the sand along the TOP edge and the flood below (the game turns it for the other sides).
    Frame 1: the warning, one thin white line where the water will reach. 2-4: the surf breaking on the sand, a
    band of foam with lace trailing into the water, rolling up and drawing back. Tiles side by side (period 16)."""
    g = fx_blank(16, 16)
    if f == 0:
        for x in range(16):
            y = 1 + round(0.7 * math.sin(2 * math.pi * x / 8))
            g[y][x] = "#ffffff"
            g[y + 1][x] = "#8ff8e2b0"
        return g
    base, lace, dens, ph = [(2, 3, 85, 0.0), (3, 5, 75, 1.6), (1, 7, 60, 3.2)][f - 1]
    for x in range(16):
        c = base + round(math.sin(2 * math.pi * x / 16 + ph))
        for y in range(0, c):
            g[y][x] = "#c7dcd0"
        g[c][x] = "#ffffff"
        g[c + 1][x] = "#8ff8e280"
        for k in range(1, lace + 1):
            y = c + 1 + k
            if y < 16 and _h(x, y, f) < dens - k * 8:
                g[y][x] = "#ffffff80" if k <= lace // 2 else "#c7dcd060"
    return g


FX_SHORE = {
    "gull_shadow": [("fx_gull_shadow_1", gull_shadow(), "A gull's shadow gliding over the sand")],
    "lamp_glow": [(f"fx_lamp_glow_{f + 1}", lamp_glow(f), f"A relit lamp's glow, frame {f + 1} of 4") for f in range(4)],
    "tide_foam": [(f"fx_tide_foam_{f + 1}", tide_foam(f), t) for f, t in
                  enumerate(["Tide foam: the warning line", "Tide foam: the surf rolls in", "Tide foam: up the sand",
                             "Tide foam: drawing back"])],
}


PROPS = {
    "prop_old_harbour": [("prop_old_harbour_1", old_harbour(), "The drowned Old Harbour: a broken arch, an empty lantern")],
    "prop_mooring_post": [("prop_mooring_post_1", mooring_post(), "Mooring post: a gull perch")],
    "prop_harbour_stump": [("prop_harbour_stump_1", harbour_stump(), "Harbour stump with its iron ring")],
    "prop_wreck_rock": [(f"prop_wreck_rock_{k + 1}", wreck_rock(k), f"Black wreck-rock, look {k + 1} of 2")
                        for k in (0, 1)],
    "prop_net_pole": [("prop_net_pole_1", net_pole(), "Net pole: a net drying on a crossbar, the gulls' perch")],
    "prop_lobster_pot": [(f"prop_lobster_pot_{k + 1}", lobster_pot(k), f"Lobster pot, look {k + 1} of 2")
                         for k in (0, 1)],
    "prop_rowboat": [(f"prop_rowboat_{k + 1}", rowboat(k), f"Beached rowboat, look {k + 1} of 2") for k in (0, 1)],
    "prop_driftwood_arch": [("prop_driftwood_arch_1", driftwood_arch(), "Driftwood arch")],
    "prop_gull_nest": [("prop_gull_nest_1", gull_nest(), "A Fog-gull's nest with two eggs and sea glass")],
    "decal_sea_glass": [(f"decal_sea_glass_{k + 1}", typed(r, GLASS_KEY), f"Sea glass, cell {k + 1} of 4")
                        for k, r in enumerate(SEA_GLASS)],
    "decal_broken_lantern": [(f"decal_broken_lantern_{k + 1}", typed(r, LANTERN_KEY),
                              f"Broken lantern, cell {k + 1} of 4") for k, r in enumerate(BROKEN_LANTERN)],
    "decal_sand_mound": [(f"decal_sand_mound_{k + 1}", typed(r, MOUND_KEY), f"Lampshell sand mound, cell {k + 1} of 4")
                         for k, r in enumerate(SAND_MOUND)],
}

if __name__ == "__main__":
    if sys.argv[1:2] == ["fx"]:
        from fx_v2 import write_plan as fx_plan
        for name in sys.argv[2:] or FX_SHORE:
            fr = FX_SHORE[name]
            for n, g, t in fr:
                print(n, fx_plan(n, g, t), "colours")
            preview(f"fx_{name}", fr, scale=8 if len(fr[0][1]) <= 16 else 4)
        sys.exit()
    for name in sys.argv[1:] or PROPS:
        fr = PROPS[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(name, fr)
