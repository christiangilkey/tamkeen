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
from props_v2 import render, write_plan, preview  # noqa: E402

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


PROPS = {
    "prop_old_harbour": [("prop_old_harbour_1", old_harbour(), "The drowned Old Harbour: a broken arch, an empty lantern")],
}

if __name__ == "__main__":
    for name in sys.argv[1:] or PROPS:
        fr = PROPS[name]
        for n, g, t in fr:
            print(n, write_plan(n, g, t), "colours")
        preview(name, fr)
