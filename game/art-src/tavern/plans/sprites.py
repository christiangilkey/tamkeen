"""The guild tavern's separate pictures, redrawn by hand to game/ART-STYLE.md at their old sizes and places (so
tavernrules.js is unchanged): the hearth fire (4 frames of 32 x 26 side by side), a candle flame (4 frames of 5 x 7),
the round table (44 x 30), the long table (84 x 30) and the stool (14 x 14). The fire and the flame are light, so they
have no outline; the furniture has the one outline round its outside and the see-through ground shadow to its lower
right. Every shape below is typed by hand: the fire's frames are hand-typed tongues placed side by side (the brighter
colour wins where two overlap), the tables' tops are typed rows cut to a typed width for each row.
"""
from tavern_common import HERE, PAL, Grid, rel, shift

HOT = "xyzabcd"   # the fire ramp, dark red to white


def brighter(t, x, y, ch):
    old = t.g[y][x]
    if old == "." or HOT.index(ch) > HOT.index(old):
        t.put(x, y, ch)


def outline(t, skip=()):
    filled = [[ch not in ".S" for ch in row] for row in t.g]
    for y in range(t.h):
        for x in range(t.w):
            if filled[y][x] or (x, y) in skip:
                continue
            if any(0 <= x + dx < t.w and 0 <= y + dy < t.h and filled[y + dy][x + dx]
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                t.put(x, y, "O")


def shadow(t, rows):
    """A ground shadow: (y, x0, x1) spans of S, only where nothing stands."""
    for y, x0, x1 in rows:
        for x in range(x0, x1 + 1):
            if t.g[y][x] == ".":
                t.put(x, y, "S")


# ---------------------------------------------------------------- the fire: 4 frames of 32 x 26
TALL = [
    "....y....", "....y....", "...yz....", "...yz....", "...yzy...", "..yzay...", "..yzaz...", "..yzaay..",
    ".yzabay..", ".yzabaz..", ".yzabbzy.", "yzabbbaz.", "yzabcbaz.", "yzabcbazy", "yzabccbay", "yzabccbaz",
    "yzbcccbaz", "yzbccdcbz", "yabcddcbz", "yabcddcbz", "zabcddcba", "abcdddcba",
]
MED = [
    "...y...", "...y...", "..yz...", "..yzy..", ".yzay..", ".yzaz..", ".yzaay.", "yzabaz.", "yzabbzy", "yzabbaz",
    "yzbcbaz", "yabccbz", "yabccbz", "zabcdcb", "abcddcb",
]
SMALL = ["..y..", ".yz..", ".yzy.", "yzay.", "yzaz.", "yzaby", "yabaz", "zabcz", "abcca"]
TONGUES = {"T": TALL, "M": MED, "S": SMALL}
FRAMES = [  # (tongue, left x, mirrored, rows sunk below the bed), then two sparks
    ([("S", 2, 0, 0), ("M", 6, 1, 1), ("T", 11, 0, 0), ("T", 16, 1, 3), ("M", 22, 0, 0), ("S", 26, 1, 1)], [(9, 3), (24, 6)]),
    ([("S", 3, 1, 1), ("M", 7, 0, 2), ("T", 12, 1, 2), ("T", 15, 0, 0), ("M", 21, 1, 1), ("S", 25, 0, 0)], [(19, 1), (6, 8)]),
    ([("M", 3, 0, 3), ("T", 9, 1, 4), ("T", 14, 0, 1), ("M", 20, 1, 0), ("S", 24, 0, 2), ("S", 27, 1, 0)], [(12, 2), (27, 9)]),
    ([("S", 2, 1, 0), ("M", 5, 1, 1), ("T", 10, 0, 3), ("T", 17, 1, 0), ("M", 22, 0, 2), ("S", 26, 0, 0)], [(15, 0), (4, 10)]),
]
BED = ["..bcbccdcbccdccbcdccbcbcb..", ".cccdccdcccddcdccdcccdcccc."]
t = Grid(128, 26, PAL)
for f, (tongues, sparks) in enumerate(FRAMES):
    ox = f * 32
    for name, x0, flip, sink in tongues:
        shape = TONGUES[name]
        for j, row in enumerate(shape):
            y = 25 - (len(shape) - 1 - j) + sink
            if not 0 <= y < 26:
                continue
            for i, ch in enumerate(row[::-1] if flip else row):
                if ch != ".":
                    brighter(t, ox + x0 + i, y, ch)
    for j, row in enumerate(BED):
        for i, ch in enumerate(row):
            if ch != "." and t.g[24 + j][ox + 3 + i] != ".":
                brighter(t, ox + 3 + i, 24 + j, ch)
    for x, y in sparks:
        t.put(ox + x, y, "b")
t.write("fire_v2", HERE)

# ---------------------------------------------------------------- a candle flame: 4 frames of 5 x 7, its foot on the wick
FLAME = [
    [".....", "..z..", "..a..", ".zba.", ".abb.", ".bcb.", "..c.."],
    [".....", "...z.", "..za.", ".zba.", ".abb.", ".bcb.", "..c.."],
    ["..z..", "..a..", ".zba.", ".abb.", ".bcb.", ".bcb.", "..c.."],
    [".....", ".z...", ".az..", ".abz.", ".abb.", ".bcb.", "..c.."],
]
t = Grid(20, 7, PAL)
for f, rows in enumerate(FLAME):
    t.rows(f * 5, 0, rows)
t.write("flame_v2", HERE)

# ---------------------------------------------------------------- the round table (44 x 30)
TOP_HALF = {1: 9, 2: 15, 3: 18, 4: 20, 5: 21, 6: 21, 7: 20, 8: 18, 9: 15, 10: 9}
TOP_TEX = [  # its boards, typed relative to each third's tone (lit on the left, in shade on the right)
    "blbbdbbbklbbdbblbbbdbbblbbdbbbdbblbbdbbbld", "dbbbldbbdbbblbbdbbbdbblbbbdbbdbbbldbbbdbbb",
    "bbdbbbdbblbbdbbbldbbbdbbdbbblbbbdbbdbblbbd", "dddddddddddddddddddddddddddddddddddddddddd",
    "lbblbbbdbbblbbdbbbdblbbdbbblbbbdbbdbbblbbd", "bbdbbldbbbdbbbdbblbbbdbbdbblbbbdbblbbdbbbl",
    "bdbbbdbblbbbdbbdbbbldbbdbbbldbbbdbbbdbbdbb", "dddddddddddddddddddddddddddddddddddddddddd",
    "blbbdbbbdbblbbbdbbdbbbldbbbdbbdbblbbbdbbdb", "bbbdbblbbbdbbdbbbdbblbbbdbbbdbbldbbbdbbbdb",
]
t = Grid(44, 30, PAL)
for y in range(1, 15):                      # the rim (the top's thickness), under the top
    hw = TOP_HALF.get(y - 3, 0)
    for x in range(44):
        if hw and abs(x - 21.5) < hw:
            RIM = ["DCCDCCCDCCDC", "CCBCCCBCCCBC", "BBABBBABBBAB"]   # its edge grain, lit left, dark right
            k = 0 if x < 14 else 1 if x < 31 else 2
            ch = RIM[k][(x + 5 * y) % 12]
            if y - 3 == 10 or (y >= 12 and abs(x - 21.5) > hw - 3):
                ch = shift(ch, -1)
            t.put(x, y, ch)
for y, hw in TOP_HALF.items():              # the top
    for x in range(44):
        if abs(x - 21.5) < hw:
            tone = "G" if x < 15 else "F" if x < 30 else "E"
            ch = rel(TOP_TEX[y - 1][x - 1] if 0 < x < 43 else "b", tone)
            if y == 1 or (abs(x - 21.5) >= hw - 1 and x < 21):
                ch = shift(tone, 2)          # its lit far edge and left rim
            elif abs(x - 21.5) >= hw - 1:
                ch = shift(tone, -1)
            t.put(x, y, ch)
PEDESTAL = ["GFEEDC", "GFEDDC", "GFEEDC", "FFEEDB", "GFEDDC", "GEEEDC", "GFEEDC", "GFEDDB", "FFEEDC", "GFEEDC"]
t.rows(19, 14, PEDESTAL)
t.rows(14, 24, ["..GFFEEEEDDDCC..", "GFFEEEDDDDDCCCBB", ".EDDDCCCCBBBBAA."])
t.rows(25, 1, ["h!hgf.", "GFEDCD", "onmmlC", "GFEDCD", "onmml.", "FEDCB."])   # a mug
t.rows(13, 2, ["!hg", "hhf", "hgf", "hgf", "ghf"])                             # a candle
outline(t)
t.put(14, 1, "b"); t.put(14, 0, "a")       # its little flame (light: no outline)
t.put(13, 1, "."); t.put(15, 1, ".")
shadow(t, [(26, 10, 36), (27, 8, 39), (28, 10, 37), (29, 15, 32)])
t.write("table_round_v2", HERE)

# ---------------------------------------------------------------- the long table (84 x 30)
def s(unit, n, k=0):
    return (unit * (n // len(unit) + 2))[k:k + n]


t = Grid(84, 30, PAL)
t.rows(1, 3, [s("HHIHHGHHHIHHHHGHHIHHHGHH", 82),
              rel(s("bblbbdbbblbbbdbbblbdbbbl", 82, 3), "F"),
              s("DDCDDDDCDDDDDCDDDCDDDDCD", 82, 1),
              s("GGHGGFGGGHGGGGFGGHGGGFGG", 82, 5),
              rel(s("bdbbblbbdbbbdbblbbbdbbdb", 82, 7), "E"),
              rel(s("dbbdbbbdblbbdbbbdbbdbbbd", 82, 2), "E")])
for y in range(3, 9):                        # the far end of the top in a little shade
    for x in range(66, 83):
        if (x + y) % 2 or x > 76:
            t.put(x, y, shift(t.g[y][x], -1))
t.rows(1, 9, [s("EEDEEEEDEEEEEDEEEDEEEEDE", 82, 4), s("CCBCCCCCBCCCCCBCCCCBCCCC", 82), s("BBABBBBBBABBBBBBABBBBBBA", 82, 6)])
LEG_L = ["GFED", "GFDD", "GFEC", "FFED", "GFED", "GEED", "GFED", "GFDC", "GFED", "FFED", "GFED", "GFEC", "GEED", "GFED", "FEDC"]
LEG_R = ["EDCB", "EDCB", "EDBB", "DDCB", "EDCB", "ECCB", "EDCB", "EDCA", "EDCB", "DDCB", "EDCB", "EDBB", "ECCB", "EDCB", "DCBA"]
t.rows(6, 12, LEG_L)
t.rows(74, 12, LEG_R)
t.rows(10, 18, [s("EDEEEDEEEDEEEEDEEEDEEEED", 64), s("CBCCCCBCCCCCBCCCCBCCCCCB", 64, 3)])
PLATE = ["..hh!hh..", ".h;,;_,h.", "..ggggf.."]
MUG = ["h!hgf.", "GFEDCD", "onmmlC", "GFEDCD", "FEDCB."]
t.rows(12, 4, PLATE)
t.rows(38, 1, MUG)
t.rows(56, 4, PLATE)
t.rows(70, 1, MUG)
outline(t)
shadow(t, [(27, 3, 82), (28, 5, 81)])
t.write("table_long_v2", HERE)

# ---------------------------------------------------------------- the stool (14 x 14)
t = Grid(14, 14, PAL)
t.rows(0, 1, [
    "....GHHHGF....",
    "..GHHIHHGGFE..",
    ".GHHHHGGGFFED.",
    ".EGGGFFFFEEDC.",
    "..DEEEDDDCCB..",
    "..FD..EC..DB..",
    "..FD..EC..DB..",
    "..FD..EC..DB..",
    "..EDDDDCCCDB..",
    "..FD..EC..DB..",
    "..FD..EC..DB..",
    "..ED..DC..CB..",
])
outline(t, skip={(x, y) for x in (4, 5, 8, 9) for y in range(7, 14) if y != 9})   # the floor shows between the legs
shadow(t, [(12, 2, 13), (13, 3, 13)])
t.write("stool_v2", HERE)
