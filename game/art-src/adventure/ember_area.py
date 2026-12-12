"""Ember springs' landmark, props, decal, air effects and vent (game/adventure-areas-art-brief.md section 2), drawn
by the helper art chat to game/ART-STYLE.md, checked by the asset chat.

Same method as shore_props.py and fx_v2.py: each picture is built here from hand-placed shapes, turned into a part map
and shaded by foes_v2.frame (Resurrect 64 only, light from the top left, flecks, one #2e222f outline outside only),
props with their soft ground shadow (#2e222f at alpha 110) to the lower right. Steam, sparks and heat carry no
outline and are partly see-through (fx_v2's fixed alpha steps); the vent lies flat on the ground like a decal.
Writes plans/<name>_<n>.txt, which the Aseprite drawing (through the MCP) must match pixel for pixel, and
preview/<name>.png. Frames and looks sit side by side in one strip.

    prop_lava_fall     96x96, 4 frames   the landmark: lava pouring off a black basalt cliff into a glowing pool
    prop_crag          32x32, 2 looks    ash-grey crags, a seam still glowing
    prop_basin_rim     32x16             a terrace basin's cream mineral lip, teal water behind it
    prop_charred_shrub 16x16             a burnt bush, ember tips (the cinder newt's)
    prop_kiln          32x32, 2 looks    a potters' kiln: lit (look 1); cold, the Collector's jars in its mouth (look 2)
    prop_jar_stack     16x32, 2 looks    his unfinished jars: raw grey clay, a curl of violet fog
    decal_coal_bed     64x16, 4 cells    coals glowing in ash (the ember tick's)
    fx_embers          16x4, 4 frames    a rising spark
    fx_heat_shimmer    128x32, 4 frames  faint wavy lines over the hottest ground
    fx_steam_column    96x48, 6 frames   a column of steam rising and spreading (also the vent's burst)
    thing_steam_vent   64x16, 4 frames   quiet, hissing (the warning), bursting, quieted for good

Run from podcast-studio: .venv/Scripts/python game/art-src/adventure/ember_area.py [name ...]
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from props_v2 import render, preview, typed, DECAL_SHADOW, SHADOW, HERE, R64  # noqa: E402
from fx_v2 import ALPHAS  # noqa: E402
from shore_props import canvas, putter, line, blob, _h  # noqa: E402

def write_plan(name, grid, title):
    """props_v2.write_plan, but steam may also be see-through at fx_v2's fixed alpha steps."""
    colours = sorted({c for r in grid for c in r if c})
    off = [c for c in colours if c[1:7] not in R64 or
           (len(c) > 7 and c not in (SHADOW, DECAL_SHADOW) and c[7:9] not in ALPHAS)]
    assert not off, (name, off)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    pal = {c: letters[i] for i, c in enumerate(colours)}
    lines = [f"# {title}", f"SIZE {len(grid[0])} {len(grid)}"] + [f"{l}={c}" for c, l in pal.items()]
    lines += ["".join(pal[c] if c else "." for c in r) for r in grid]
    (HERE / "plans" / f"{name}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(colours)


# Ramps, darkest first, all Resurrect 64
BASALT = "2e222f 3e3546 625565 7f708a"                              # the black cliff
CRAG = "2e222f 3e3546 625565 7f708a 9babb2"                         # ash-grey crag rock
TRAV = "625565 7f708a 9babb2 c7dcd0"                                # cream mineral crust
LAVA = ["#6e2727", "#b33831", "#ea4f36", "#fb6b1d", "#f79617", "#f9c22b", "#fbff86"]   # cool to hottest
BRICK = "45293f 6e2727 9e4539 cd683d"                               # the kilns' fired brick
CLAY = "625565 7f708a 9babb2 c7dcd0"                                # unfired clay, grey
CHAR = "2e222f 45293f 694f62"                                       # charred wood
ASH = "#9babb2"
FOG = ("#6b3e75", "#905ea9", "#a884f3")                             # the Collector's violet fog


def rows_of(g):
    return ["".join(r) for r in g]


# ================================================================ prop_lava_fall: 96 x 96, footprint 6, 4 frames (a
# slow loop). A black basalt cliff, broad at its foot, a notch in its brow where the lava spills over; the fall runs
# down a chute in the cliff face into a glowing pool at the foot, its crust plates drifting. Bright streaks run down
# the fall: each frame they move 4 px, the pattern repeats every 16 px, so frame 4 leads back into frame 1. Steam off
# the pool. Its foot on row 90, the shadow below to the right.
FOOT = 90
CLIFF_TOP = [52, 44, 37, 31, 26, 22, 19, 16, 14, 12, 10, 9, 8, 7, 7, 6, 6, 7, 8, 9, 11, 12, 12, 11, 10, 10, 9, 9, 10,
             11, 12, 14, 15, 15, 14, 13, 12, 12, 11, 11, 12, 12, 13, 13, 14, 15, 16, 16, 15, 14, 13, 13, 14, 15, 17,
             18, 18, 17, 16, 16, 17, 18, 19, 21, 22, 22, 21, 20, 21, 22, 24, 26, 28, 30, 32, 35, 38, 41, 45, 49, 54,
             59, 64, 70]                                             # columns 6 to 89


def chute(y):
    """The fall's left and right edge at row y: narrow at the notch (row 12), widening as it falls."""
    w = 3 + (y - 12) * 0.12
    c = 46 + math.sin(y / 9.0) * 1.5
    return int(round(c - w)), int(round(c + w))


def lava_fall(f):
    g, fixed = canvas(96, 96)
    put = putter(g)
    blob(put, CLIFF_TOP, 6, FOOT, "C")
    for x in range(2, 6):                                            # the foot spreads a little
        for y in range(FOOT - 3 + (5 - x) // 2, FOOT + 1):
            put(x, y, "C")
    for x in range(90, 94):
        for y in range(FOOT - 4 + (x - 90) // 2, FOOT + 1):
            put(x, y, "C")
    for y in range(10, 78):                                          # the fall, in its chute
        a, b = chute(y)
        for x in range(a, b + 1):
            put(x, y, "L")
    for y in range(76, FOOT):                                        # the pool at the foot, an oval seen from above
        for x in range(20, 76):
            if ((x - 47.5) / 27.5) ** 2 + ((y - 83.5) / 6.5) ** 2 <= 1:
                put(x, y, "P")
    # ledges: a lit shelf every so often across the face (rock strata), broken by the chute
    rows = rows_of(g)
    for y0, xa, xb in ((30, 14, 38), (34, 56, 80), (48, 9, 36), (52, 58, 86), (64, 7, 30), (66, 62, 88), (40, 20, 33)):
        for x in range(xa, xb):
            yy = y0 + (_h(x, y0) < 25)
            if rows[yy][x] == "C":
                fixed[(x, yy)] = "#7f708a" if _h(x, yy, 2) < 55 else "#625565"
                if rows[yy + 1][x] == "C":
                    fixed[(x, yy + 1)] = "#2e222f"
    # cracks in the face that glow from the heat behind, near the chute
    for pts in (((38, 22), (37, 24), (38, 26), (36, 28)), ((55, 40), (57, 42), (56, 45)), ((35, 56), (33, 58), (34, 61)),
                ((59, 60), (61, 62), (60, 65), (62, 67))):
        for k, (x, y) in enumerate(pts):
            if rows[y][x] == "C":
                fixed[(x, y)] = LAVA[1] if k % 2 else LAVA[0]
    # the fall: a hot core down its middle, darker edges, bright streaks flowing down (period 16, 4 px per frame)
    for y in range(10, 78):
        a, b = chute(y)
        for x in range(a, b + 1):
            edge = min(x - a, b - x)
            s = (y - 4 * f + _h(x, 0, 4) % 16) % 16                   # each column its own phase: falling drips
            if edge == 0:
                c = LAVA[1] if s < 12 else LAVA[2]
            elif edge == 1:
                c = LAVA[3] if s < 9 else LAVA[4]
            else:
                c = LAVA[4] if s < 6 else LAVA[5] if s < 12 else LAVA[6]
            fixed[(x, y)] = c
    for x in range(chute(10)[0] - 2, chute(10)[1] + 3):              # the lip of the notch, lit by the lava
        if rows[10][x] == "C" or rows[11][x] == "C":
            fixed[(x, 9 if rows[9][x] == "C" else 10)] = LAVA[3]
    # the pool: glowing, crust plates drifting slowly to the right (1 px a frame), a splash ring under the fall
    for y in range(76, FOOT):
        for x in range(20, 76):
            if rows[y][x] != "P":
                continue
            d = ((x - 47.5) / 27.5) ** 2 + ((y - 83.5) / 6.5) ** 2
            c = LAVA[2] if d > 0.75 else LAVA[3] if d > 0.35 else LAVA[4]
            if d > 0.3 and _h(x // 3, y // 2, 9) < 22 and _h(x, y, 10) < 80:
                c = LAVA[0] if d > 0.6 else LAVA[1]                    # a cooled crust plate floating on it
            elif d <= 0.35 and _h(x, y, 11 + f) < 14:
                c = LAVA[5]                                           # the hot heart churning
            fixed[(x, y)] = c
    for k, (dx, dy) in enumerate(((-6, 0), (-4, -1), (4, -1), (6, 0), (-2, -2), (2, -2), (0, -1))):
        x, y = 47 + dx + (k % 2 if f % 2 else 0), 78 + dy
        if rows[y][x] in "PL":
            fixed[(x, y)] = LAVA[6] if (k + f) % 3 == 0 else LAVA[5]
    # steam off the pool, see-through, rising and drifting right with the frames
    for k, (x0, y0) in enumerate(((30, 72), (58, 70), (68, 74), (24, 75))):
        for j in range(5):
            y = y0 - j * 3 - (f + k) % 4
            x = x0 + j // 2 + (1 if (j + f) % 3 == 0 else 0)
            for dx in range(-1 - (j > 1), 2 + (j > 2)):
                if rows[y][x + dx] in "C." and _h(x + dx, y, k) < 70 - j * 10:
                    fixed[(x + dx, y)] = "#c7dcd060" if j < 3 else "#9babb240"
    for x, y in ((14, 20), (18, 13), (24, 9), (66, 15), (73, 22)):   # ash on the brow
        if rows[y][x] == "C":
            fixed[(x, y)] = ASH
    parts = dict(C=(BASALT, 2, 1.3, 0.7), L=LAVA[4], P=LAVA[3])
    grid = render((g, fixed, (50.0, 91.5, 44.0, 3.2)), parts, "LPC")
    return grid


# ================================================================ prop_crag: 32 x 32, 2 looks. Ash-grey crags of the
# springs: look 1 a tall split spire with a smaller one leaning on it, a seam near its foot still glowing; look 2 a
# broad crag with a ledge, a teal mineral crust run down its face. Ash caught on the lit tops. Feet on row 28.
def crag(look):
    g, fixed = canvas(32, 32)
    put = putter(g)
    if look == 0:
        blob(put, [24, 19, 14, 10, 7, 5, 4, 4, 5, 6, 8, 9, 11, 12, 14], 3, 28, "K")
        blob(put, [20, 15, 12, 10, 9, 10, 11, 13, 15, 17, 19, 22, 25], 16, 28, "k")
        seam = [(11, 23), (12, 24), (12, 25), (13, 26)]
        splits = [(10, 8), (10, 9), (11, 10), (11, 11), (10, 12), (11, 13), (21, 14), (22, 15), (22, 16)]
        ash = [(8, 4), (9, 4), (7, 5), (10, 5), (20, 9), (21, 9), (19, 10), (5, 10)]
        mineral = []
    else:
        blob(put, [24, 20, 17, 15, 14, 13, 13, 12, 12, 13, 15, 16, 16, 16, 15, 14, 14, 15, 16, 18, 20, 22, 25], 4, 28,
             "K")
        for x in range(13, 19):
            put(x, 17, "e")                                         # the ledge, a slab standing out
        put(12, 18, "e"); put(19, 18, "e")
        seam = [(21, 24), (22, 25), (22, 26)]
        splits = [(9, 17), (10, 18), (10, 19), (11, 20), (17, 22), (18, 23)]
        ash = [(10, 12), (11, 12), (12, 12), (8, 13), (19, 14), (20, 14), (14, 16), (15, 16)]
        mineral = [(6, 16), (6, 17), (7, 18), (6, 19), (7, 20), (7, 21), (8, 22)]
    rows = rows_of(g)
    for k, (x, y) in enumerate(seam):
        if rows[y][x] in "Kk":
            fixed[(x, y)] = LAVA[3] if k == 1 else LAVA[1]
    for x, y in splits:
        if rows[y][x] in "Kk":
            fixed[(x, y)] = "#2e222f"
    for x, y in ash:
        if rows[y][x] in "Kke":
            fixed[(x, y)] = "#c7dcd0" if (x + y) % 3 == 0 else ASH
    for k, (x, y) in enumerate(mineral):
        if rows[y][x] in "Kk":
            fixed[(x, y)] = "#30e1b9" if k < 3 else "#0eaf9b"
    parts = dict(K=(CRAG, 2, 1.3, 0.7), k=(CRAG, 1, 1.2, 0.7), e=(CRAG, 3, 0.6, 0.5))
    return render((g, fixed, (17.0, 29.4, 14.0, 2.0)), parts, "ekK")


# ================================================================ prop_basin_rim: 32 x 16. The lip of a terrace basin:
# a low curved wall of cream mineral crust (travertine), scalloped where it overflowed, rust stains down its face, the
# basin's teal water showing over its top. Foot on row 13.
def basin_rim():
    g, fixed = canvas(32, 16)
    put = putter(g)
    blob(put, [10, 8, 7, 6, 6, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 7, 8, 10], 2, 13, "R")
    for x in range(6, 26):                                           # the water, over the far lip
        put(x, 4, "w")
        if 8 <= x <= 23:
            put(x, 3, "w")
    rows = rows_of(g)
    for x in range(3, 29):                                           # the scalloped drip line, a third of the way down
        y = 8 + (1 if (x // 3) % 2 else 0)
        if rows[y][x] == "R":
            fixed[(x, y)] = "#7f708a"
    for x, y in ((8, 9), (8, 10), (9, 11), (17, 10), (17, 11), (24, 9), (24, 10), (25, 11)):
        if rows[y][x] == "R":
            fixed[(x, y)] = "#cd683d" if y < 11 else "#9e4539"       # rust stains
    for x, y in ((10, 3), (11, 3), (19, 4), (14, 4)):
        fixed[(x, y)] = "#8ff8e2"
    for x in range(5, 27):
        if rows[5][x] == "R":
            fixed[(x, 5)] = "#ffffff" if x % 4 == 1 else "#c7dcd0"   # the wet lip
    parts = dict(R=(TRAV, 2, 1.0, 0.6), w=("0b5e65 0b8a8f 0eaf9b 30e1b9", 2, 0.6, 0.3))
    return render((g, fixed, (17.0, 14.2, 14.0, 1.5)), parts, "wR")


# ================================================================ prop_charred_shrub: 16 x 16. A bush burnt to black
# twigs, its tips still smouldering (the cinder newt's), a ring of pale ash at its foot. Foot on row 13.
def charred_shrub():
    g, fixed = canvas(16, 16)
    put = putter(g)
    for a, b in (((7, 13), (4, 6)), ((7, 13), (7, 3)), ((8, 13), (11, 5)), ((6, 10), (2, 8)), ((9, 10), (13, 8)),
                 ((5, 8), (5, 4)), ((10, 8), (10, 3))):
        line(put, a, b, "t")
    for x in range(6, 10):
        put(x, 13, "t"); put(x, 12, "t")
    for x in (4, 5, 10, 11):
        put(x, 13, "a")
    put(3, 13, "a"); put(12, 13, "a")
    for (x, y), c in (((4, 6), LAVA[3]), ((7, 3), LAVA[5]), ((11, 5), LAVA[3]), ((2, 8), LAVA[1]), ((13, 8), LAVA[1]),
                      ((10, 3), LAVA[3]), ((5, 4), LAVA[1])):
        fixed[(x, y)] = c
    parts = dict(t=(CHAR, 1, 0.8, 0.5), a=("7f708a 9babb2 c7dcd0", 1, 0.6, 0.4))
    return render((g, fixed, (8.5, 14.0, 6.0, 1.3)), parts, "at")


# ================================================================ prop_kiln: 32 x 32, 2 looks. A potters' beehive kiln
# of fired brick, an arched firing mouth at its foot and a smoke hole on top. Look 1: lit, the mouth glowing; look 2:
# cold and cracked, the Collector's unfinished jars stacked in its mouth, a curl of his violet fog. Feet on row 28.
def kiln(look):
    g, fixed = canvas(32, 32)
    put = putter(g)
    for y in range(6, 29):
        for x in range(32):
            # a dome on a short drum: round top to row 17, then straight sides flaring a hair to the foot
            if y <= 17:
                inside = ((x - 15.5) / 12.0) ** 2 + ((y - 17.5) / 11.5) ** 2 <= 1
            else:
                inside = abs(x - 15.5) <= 12.0 + (y - 17) * 0.12
            if inside:
                put(x, y, "B")
    for x in range(13, 19):                                         # the smoke hole's collar
        put(x, 5, "c"); put(x, 6, "c")
    rows = rows_of(g)
    for y in range(7, 29):                                          # brick courses, joints staggered
        for x in range(32):
            if rows[y][x] != "B":
                continue
            if y % 3 == 0 or (x + (y // 3) * 3) % 6 == 0:
                fixed[(x, y)] = "#45293f"
    for y in range(18, 29):                                         # the firing mouth: a round-topped arch
        for x in range(10, 22):
            if abs(x - 15.5) <= 5 and (y >= 22 or ((x - 15.5) / 5.0) ** 2 + ((y - 22) / 4.5) ** 2 <= 1):
                if look == 0:
                    d = abs(x - 15.5) / 5 + (28 - y) / 14
                    fixed[(x, y)] = LAVA[6] if d < 0.45 else LAVA[5] if d < 0.7 else LAVA[3] if d < 0.95 else LAVA[1]
                else:
                    fixed[(x, y)] = "#2e222f"
    for x, y in ((15, 5), (16, 5), (15, 6), (16, 6)):
        fixed[(x, y)] = LAVA[3] if look == 0 else "#2e222f"         # the smoke hole
    if look == 0:
        for x, y in ((9, 21), (22, 21), (10, 19), (21, 19)):
            fixed[(x, y)] = "#cd683d"                               # the bricks round the mouth lit by the fire
        for x, y in ((13, 3), (14, 2), (16, 1), (15, 3)):
            put(x, y, "s")                                          # a wisp of smoke
    else:
        for x, y in ((7, 12), (8, 13), (8, 14), (9, 15), (23, 9), (22, 10), (23, 11)):
            fixed[(x, y)] = "#2e222f"                               # cracks in the cold dome
        for jx, jy in ((11, 23), (17, 23), (14, 19)):              # three unfinished jars stacked in the mouth
            for dy, (a, b) in enumerate(((1, 2), (0, 3), (0, 3), (0, 3), (1, 2))):
                for dx in range(a, b + 1):
                    fixed[(jx + dx, jy + dy)] = "#9babb2" if dx == a else "#7f708a" if dx < b else "#625565"
            fixed[(jx + 1, jy)] = "#c7dcd0"
        for x, y in ((20, 18), (21, 17), (22, 16), (22, 15), (21, 14)):
            put(x, y, "f")                                          # his violet fog curling out
    parts = dict(B=(BRICK, 2, 1.2, 0.6), c=(BRICK, 1, 0.6, 0.4), s=("7f708a 9babb2", 0, 0.4, 0),
                 f=(" ".join(c[1:] for c in FOG), 1, 0.8, 0))
    return render((g, fixed, (17.5, 29.5, 13.5, 1.9)), parts, "fscB")


# ================================================================ prop_jar_stack: 16 x 32, 2 looks. The Collector's
# unfinished jars stacked on a terrace: raw grey clay, no glaze, no cork, a thread of violet fog from one mouth.
# Look 1: two jars and one on top; look 2: a tall jar, a small one, a shard. Feet on row 28.
def _jar(put, x0, y0, w, h, ch):
    """A jar: a lip, a short neck, a round shoulder and belly, a narrow foot. (x0, y0) its top-left."""
    for j in range(h):
        t = j / max(h - 1, 1)
        if j == 0:
            half = w * 0.3
        elif j == 1:
            half = w * 0.2
        elif j == h - 1:
            half = w * 0.28
        else:
            half = w * 0.5 * max(0.62, 1 - ((t - 0.5) / 0.62) ** 2)
        a, b = round(x0 + w / 2 - 0.5 - half), round(x0 + w / 2 - 0.5 + half)
        for x in range(a, b + 1):
            put(x, y0 + j, ch)


def jar_stack(look):
    g, fixed = canvas(16, 32)
    put = putter(g)
    if look == 0:
        _jar(put, 1, 18, 7, 11, "a")
        _jar(put, 8, 17, 7, 12, "b")
        _jar(put, 4, 7, 7, 11, "c")
        mouths = [(4, 18), (11, 17), (7, 7)]
        fog = [(7, 6), (8, 5), (8, 4), (7, 3), (8, 2)]
    else:
        _jar(put, 2, 9, 8, 20, "a")
        _jar(put, 9, 20, 6, 9, "b")
        for x, y in ((11, 28), (12, 28), (13, 27)):
            put(x + 1, y, "d")                                       # a shard (moved clear of the small jar)
        mouths = [(5, 9), (11, 20)]
        fog = [(5, 8), (6, 7), (6, 6), (5, 5), (6, 4), (7, 3)]
    for x, y in mouths:
        fixed[(x, y)] = "#2e222f"
        if g[y][x + 1] != ".":
            fixed[(x + 1, y)] = "#2e222f"
    rows = rows_of(g)
    for x in range(16):                                             # a scored ring round each belly, the potter's mark
        for ch, y in (("a", 24 if look == 0 else 20), ("b", 23 if look == 0 else 24), ("c", 12)):
            if y < 32 and rows[y][x] == ch:
                fixed[(x, y)] = "#625565"
    for k, (x, y) in enumerate(fog):
        put(x, y, "f")
    parts = dict(a=(CLAY, 2, 1.1, 0.6), b=(CLAY, 2, 1.0, 0.6), c=(CLAY, 2, 1.1, 0.6), d=(CLAY, 1, 0.5, 0),
                 f=(" ".join(c[1:] for c in FOG), 1, 0.8, 0))
    return render((g, fixed, (8.5, 29.4, 7.0, 1.6)), parts, "fdcba")


# ================================================================ decal_coal_bed: 64 x 16, 4 cells of 16. Coals glowing
# in a bed of ash, the ember tick's: black lumps with red and orange hearts, pale ash round them. Flat, no outline.
COAL_KEY = dict(k="#2e222f", d="#3e3546", r="#b33831", o="#fb6b1d", y="#f9c22b", a="#7f708a", A="#9babb2",
                g="#625565", s=DECAL_SHADOW)
COAL_BED = [
    ["................", "................", "....gaa.........", "...gakd..aAg....", "..gakrds.akdg...",
     "..akroks.adrkg..", "..gkdkss.gkokdg.", "...gssa..akrkds.", "....a.gaagkdkss.", ".....gakdgassa..",
     ".....akrkdg.....", ".....gkkdsa.....", "......gsssg.....", "........g.......", "................",
     "................"],
    ["................", "................", "..........g.....", ".........gaA....", "..g.....akdkg...",
     ".gaAg..gkoykd...", ".akdkg.akrokds..", ".gkrkd.gkkdss...", "..gkdss.gss.....", "...gss..........",
     "........gaag....", ".......gakdkg...", ".......akrdss...", "........gss.....", "................",
     "................"],
    ["................", "................", "................", "......gaAg......", ".....gkkdkg.....",
     "....akrokkdg....", "....gkoyrdks....", "....akrrkdss....", ".....gkkdss.....", "......gssg......",
     "...g........g...", "..gag......gaA..", "..akdg.....akd..", "..gss......gss..", "................",
     "................"],
    ["................", "................", "................", "...gaa..........", "..gakdg...gaag..",
     "..akrds..gakdkg.", "..gkdss..akrokd.", "...gss...gkkdss.", "..........gss...", ".....g..........",
     "....gaAg........", "....akrdg.......", "....gkdss.......", ".....gss........", "................",
     "................"],
]


# ================================================================ effects (web/game-art/adventure/fx/). No outline.
def blank(W, H):
    return [[None] * W for _ in range(H)]


def embers(f):
    """A rising spark, like Willow's firefly: a dim red point, a gold bead, flaring white-hot with a glow, fading."""
    g = blank(4, 4)
    if f == 0:
        g[2][1] = "#b33831"
    elif f == 1:
        g[1][1], g[1][2], g[2][1], g[2][2] = "#f9c22b", "#fb6b1d", "#fb6b1d", "#b33831"
    elif f == 2:
        g[1][1], g[1][2], g[2][1], g[2][2] = "#fbff86", "#f9c22b", "#f9c22b", "#fb6b1d"
        for x, y in [(1, 0), (2, 0), (0, 1), (3, 1), (0, 2), (3, 2), (1, 3), (2, 3)]:
            g[y][x] = "#fb6b1d80"
    else:
        g[1][1], g[1][2], g[2][1] = "#fb6b1d", "#b33831", "#b33831"
    return g


def heat_shimmer(f):
    """Three faint wavy lines of warm air, see-through, their waves sliding up a quarter period a frame."""
    g = blank(32, 32)
    for k, (y0, x0, x1) in enumerate(((7, 4, 26), (16, 8, 30), (25, 2, 22))):
        for x in range(x0, x1):
            y = y0 + round(2 * math.sin((x + 8 * f + k * 5) * 2 * math.pi / 16))
            fade = min(x - x0, x1 - 1 - x)
            g[y][x] = "#ffffff40" if fade >= 3 and (x + k) % 5 else "#fdcbb040"
    return g


def steam_column(f):
    """Steam rising from a vent and spreading: a puff (frame 1), a column climbing (2-3), full and spreading at the
    top (4), breaking away (5), the last wisps (6). Pale grey-green to grey, see-through, thinner as it rises."""
    g = blank(16, 48)
    tops = [40, 28, 16, 6, 2, 0]
    bots = [47, 47, 47, 46, 34, 16]
    top, bot = tops[f], bots[f]
    for y in range(top, bot + 1):
        up = (47 - y) / 47
        half = 1.5 + up * 5 + 1.2 * math.sin(y * 0.7 + f)
        if f >= 3 and y < 14:
            half += (14 - y) * 0.25                                   # the top mushrooms out
        c = 7.5 + math.sin(y * 0.35 + f * 0.9) * 1.2
        for x in range(16):
            d = abs(x + 0.5 - c) / max(half, 0.5)
            if d > 1 or _h(x, y, f) < 3 + up * 16:
                continue
            core = d < 0.45 and y > top + 2
            if y > 36:
                col = "#ffffffb0" if core else "#c7dcd0b0"
            elif y > 18:
                col = "#c7dcd080" if core else "#9babb280"
            else:
                col = "#c7dcd060" if core else "#9babb240"
            if f == 5:
                col = col[:7] + "40"
            g[y][x] = col
    return g


# ================================================================ thing_steam_vent: 64 x 16, 4 frames of 16 (web/game-
# art/adventure/things/). A crack in the cooled crust, flat on the ground: (1) quiet, a dull red line; (2) hissing and
# glowing, the warning: the crack bright orange, a ring of glow round it and a thin hiss of steam; (3) bursting: the
# crack white-hot (the steam column rises from it); (4) quieted for good: cracked shut and grey, after its toad is
# beaten. A low mound of crust round it, lit up-left, with the decals' soft shadow.
VENT = ["................", "................", "................", "................", ".....mmmmmm.....",
        "...mmmmmmmmmm...", "..mmmmmmmmmmmm..", "..mmmmmmmmmmmms.", ".mmmmmmmmmmmmms.", "..mmmmmmmmmmmss.",
        "...mmmmmmmmmss..", ".....mmmmsss....", "................", "................", "................",
        "................"]
CRACK = [(4, 8), (5, 8), (6, 7), (7, 8), (8, 8), (9, 7), (10, 7), (11, 8)]


def steam_vent(f):
    g = [[None] * 16 for _ in range(16)]
    for y, row in enumerate(VENT):
        for x, ch in enumerate(row):
            if ch == "m":
                lit = (y <= 5) or (x <= 3 and y <= 8)
                dark = (y >= 10) or (x >= 13)
                c = "#625565" if lit else "#2e222f" if dark else "#3e3546"
                if (x * 7 + y * 3) % 11 == 0 and not lit:
                    c = "#45293f"
                g[y][x] = c
            elif ch == "s":
                g[y][x] = DECAL_SHADOW
    hot = [["#6e2727", "#b33831"], ["#fb6b1d", "#f9c22b"], ["#f9c22b", "#fbff86"], ["#625565", "#7f708a"]][f]
    for k, (x, y) in enumerate(CRACK):
        g[y][x] = hot[1] if 2 <= k <= 5 else hot[0]
        if f == 3:
            g[y][x] = "#625565" if k % 2 else "#7f708a"
    if f in (1, 2):
        for x, y in ((5, 7), (8, 7), (11, 7), (6, 9), (9, 8), (10, 8), (4, 9), (7, 9)):
            if g[y][x] not in (hot[0], hot[1]):
                g[y][x] = "#b33831" if f == 1 else "#fb6b1d"            # the crust round it glowing
    if f == 1:
        for x, y in ((7, 6), (7, 5), (8, 4), (8, 3), (7, 2)):         # a thin hiss of steam (the warning)
            g[y][x] = "#c7dcd0b0" if y >= 5 else "#c7dcd080" if y >= 3 else "#9babb240"
        for x, y in ((10, 6), (11, 5), (11, 4)):
            g[y][x] = "#c7dcd080" if y >= 5 else "#9babb260"
    if f == 2:
        for x, y in ((6, 6), (7, 6), (8, 6), (9, 6), (7, 5), (8, 5), (6, 4), (7, 4), (8, 4), (9, 4), (7, 3), (8, 3)):
            g[y][x] = "#ffffffb0" if y >= 5 else "#c7dcd0b0"          # the foot of the burst
    if f == 3:
        for x, y in ((5, 6), (10, 9), (12, 7)):
            g[y][x] = "#9babb2"                                       # ash settled on it
    return g


PROPS = {
    "prop_lava_fall": [(f"prop_lava_fall_{f + 1}", lava_fall(f), f"Lava fall, frame {f + 1} of 4") for f in range(4)],
    "prop_crag": [(f"prop_crag_{k + 1}", crag(k), f"Crag, look {k + 1} of 2") for k in (0, 1)],
    "prop_basin_rim": [("prop_basin_rim_1", basin_rim(), "Basin rim")],
    "prop_charred_shrub": [("prop_charred_shrub_1", charred_shrub(), "Charred shrub")],
    "prop_kiln": [(f"prop_kiln_{k + 1}", kiln(k), ["Potters' kiln, lit", "Potters' kiln, cold, his jars in it"][k])
                  for k in (0, 1)],
    "prop_jar_stack": [(f"prop_jar_stack_{k + 1}", jar_stack(k), f"Stack of unfinished jars, look {k + 1} of 2")
                       for k in (0, 1)],
    "decal_coal_bed": [(f"decal_coal_bed_{k + 1}", typed(r, COAL_KEY), f"Coal bed, cell {k + 1} of 4")
                       for k, r in enumerate(COAL_BED)],
}
FX = {
    "embers": [(f"fx_embers_{f + 1}", embers(f), f"A rising spark, frame {f + 1} of 4") for f in range(4)],
    "heat_shimmer": [(f"fx_heat_shimmer_{f + 1}", heat_shimmer(f), f"Heat shimmer, frame {f + 1} of 4") for f in range(4)],
    "steam_column": [(f"fx_steam_column_{f + 1}", steam_column(f), f"Steam column, frame {f + 1} of 6") for f in range(6)],
    "steam_vent": [(f"thing_steam_vent_{f + 1}", steam_vent(f), t) for f, t in
                   enumerate(["Steam vent: quiet", "Steam vent: hissing, the warning", "Steam vent: bursting",
                              "Steam vent: quieted for good"])],
}

if __name__ == "__main__":
    from fx_v2 import write_plan as fx_plan
    names = sys.argv[1:] or list(PROPS) + list(FX)
    for name in names:
        if name in FX:
            fr = FX[name]
            for n, g, t in fr:
                print(n, fx_plan(n, g, t), "colours")
            preview(f"fx_{name}", fr, scale=8 if len(fr[0][1]) <= 16 else 4)
        else:
            fr = PROPS[name]
            for n, g, t in fr:
                print(n, write_plan(n, g, t), "colours")
            preview(name, fr)
