"""The festival's pieces for every season (the owner, 2026-11-28: "build the festival", with the recommended picks: all
four seasons, recoloured bunting plus a table per season; the festival order gives the season's home decoration).
Hand-designed pixel plans, in autumn_festival.py's palette and style (each part placed on purpose; nothing random).
Writes, the plans grid.py reads:
- bunting_spring.txt, bunting_summer.txt, bunting_winter.txt (48 x 12): autumn's bunting (bunting.txt) with the
  season's pennants: spring pink, cream, leaf green and gold; summer red, gold, sky blue and white; winter ice blue,
  white, holly red and silver;
- spring_table.txt, summer_table.txt, winter_table.txt (36 x 26): autumn's trestle table under a cream cloth, its
  stripe in the season's colour, and on it the season's harvest:
  spring: a basket of strawberries, a jar of blossom branches, a bunch of carrots;
  summer: a melon with a slice cut, a basket of blueberries, three ears of corn;
  winter: a pot of cocoa with two steaming mugs, a basket of winter pears;
- blossom_lantern.txt, sun_lantern.txt, harvest_lantern.txt, snow_lantern.txt (32 x 32): the season's home
  decoration, a lantern on a little wooden post to stand indoors: a pink paper lantern with a sprig of blossom, a gold
  one with a sun on its paper, an orange one with a tuft of wheat at its foot, and a stone snow lantern, snow on its
  roof, its window lit.
"""
import math
from pathlib import Path

from autumn_festival import PAL as AUTUMN_PAL

PAL = dict(AUTUMN_PAL)
PAL.update({
    # spring
    "1": "#fcd0dc", "2": "#f08cac", "3": "#c4507a",          # blossom pink, light to dark
    "4": "#d6f0a0", "5": "#9cce62", "j": "#5e9a3c",          # leaf green
    # summer
    "s": "#b8e4fa", "S": "#6fb4e8", "t": "#3a78b0",          # sky blue
    "m": "#a8d880", "M": "#5e9a3c", "n": "#2e5a22",          # melon rind
    "f": "#f8a8a0", "F": "#e0605a",                          # melon flesh
    "b": "#7a90e8", "u": "#3a52b0", "U": "#1e2a6a",          # blueberries
    # winter
    "i": "#e4f4ff", "I": "#a8cce8", "l": "#6a90b8",          # ice blue
    "R": "#c84040", "y": "#9a2a30", "Y": "#5c1418",          # holly red
    "v": "#d8dce4", "V": "#a8acb8", "z": "#767a88",          # silver, stone
    "P": "#c0783a", "Q": "#8a4a22",                          # the copper pot
    "T": "#6a3a22", "Z": "#f4e8d8",                          # cocoa, steam
    "L": "#e8ea7a", "H": "#b8c83a", "J": "#6a7a1a",          # winter pears
    "W": "#ffffff", "X": "#fff2a8",                          # snow, a lit window
    "@": "#120c18",                                          # game/ART-STYLE.md's one outline (the poles)
})


class Grid:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [["."] * w for _ in range(h)]

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h and ch != ".":
            self.g[y][x] = ch

    def rows(self, x0, y0, art):
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                self.put(x0 + i, y0 + j, ch)

    def write(self, name):
        used = {ch for r in self.g for ch in r if ch != "."}
        lines = [f"# {name} (planned by hand: game/art-src/festival/plans/seasons_festival.py)", f"SIZE {self.w} {self.h}"]
        lines += [f"{k}={v}" for k, v in PAL.items() if k in used]
        lines += ["".join(r) for r in self.g]
        Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))


# ---------------------------------------------------------------- the bunting, recoloured
def bunting(name, flags):
    b = Grid(48, 12)
    rope = {x: 1 + round(4 * math.sin(math.pi * x / 47)) for x in range(48)}  # (as autumn's: it sags most in the middle)
    for k, x0 in enumerate(range(3, 44, 6)):
        lt, bd, dk = flags[k % 4]
        top = max(rope[x] for x in range(x0, x0 + 5)) + 1
        b.rows(x0, top, [lt + bd * 3 + dk, lt + bd * 3 + dk, "." + lt + bd + dk, ".." + dk])
    for x in range(48):
        b.put(x, rope[x], "a" if x % 5 == 2 else "e")
    b.write(name)


bunting("bunting_spring", [("1", "2", "3"), ("h", "k", "x"), ("4", "5", "j"), ("6", "7", "8")])
bunting("bunting_summer", [("A", "B", "D"), ("6", "7", "8"), ("s", "S", "t"), ("h", "k", "x")])
bunting("bunting_winter", [("i", "I", "l"), ("h", "k", "x"), ("R", "y", "Y"), ("v", "V", "z")])


# ---------------------------------------------------------------- the tables
def table(stripe):
    """Autumn's trestle table and cloth, the cloth's stripe (light, dark) in the season's colour."""
    t = Grid(36, 26)
    for y in range(20, 25):
        for x, ch in ((5, "r"), (6, "p"), (29, "r"), (30, "p")):
            t.put(x, y, ch)
    for x in range(7, 29):
        t.put(x, 22, "p")
    for x in range(3, 33):
        t.put(x, 25, "E")
    for y in range(12, 20):
        for x in range(2, 34):
            if x in (2, 33):
                ch = "K"
            elif y == 12:
                ch = "h" if x < 18 else "k"
            elif y in (16, 17):
                ch = stripe[0] if y == 16 else stripe[1]
            else:
                ch = "k" if x < 26 else "x"
            t.put(x, y, ch)
    for x in range(2, 34):
        t.put(x, 11, "K")
        if (x - 2) % 4 in (0, 1):
            t.put(x, 20, "x")
        t.put(x, 19, "x" if x >= 26 else "k")
    return t


def basket(t, x0, x1, rim_y, fruit):
    """A woven basket from x0 to x1 (its rim at rim_y, its foot on the table's edge at row 11), the fruit heaped in it:
    `fruit` a list of (x, y, art)."""
    for y in range(rim_y + 1, 12):
        k = (11 - y) // 2
        for x in range(x0 + 1 - k, x1 + k):
            t.put(x, y, "K" if x in (x0 + 1 - k, x1 - 1 + k) else ("a" if (x + y) % 2 else "r"))
    for x in range(x0, x1 + 1):
        t.put(x, rim_y, "q" if x not in (x0, x1) else "K")
    for (fx, fy, art) in fruit:
        t.rows(fx, fy, art)


# spring: strawberries, a jar of blossom, a bunch of carrots
sp = table(("2", "3"))
BERRY = [".j.", "ABB", "BBD", ".D."]
basket(sp, 3, 12, 7, [(4, 4, BERRY), (7, 3, BERRY), (10, 4, BERRY)])
sp.rows(16, 7, ["KssK", "KssK", "KstK", "KstK", "KKKK"])  # the jar, glass catching the light
# the branches: three from the jar's mouth, each ending in a cluster of blossom (a pink heart, paler petals round it,
# a darker petal in the shade under it)
for (x, y) in ((17, 6), (16, 5), (15, 4), (14, 3), (18, 6), (18, 5), (18, 4), (18, 3), (18, 2), (19, 5), (20, 4), (21, 3)):
    sp.put(x, y, "e")
for (cx, cy) in ((14, 2), (18, 1), (22, 2)):
    for (dx, dy, ch) in ((0, 0, "2"), (-1, 0, "1"), (1, 0, "1"), (0, -1, "1"), (0, 1, "3")):
        sp.put(cx + dx, cy + dy, ch)
sp.put(16, 3, "1")                               # a single blossom on the way up
sp.put(20, 3, "2")
for k, x in enumerate((25, 27, 29)):             # three carrots lying in a bunch, their tops tied
    sp.rows(x, 6 + k % 2, ["4j", "j5", "cC", "CO", "Co", ".O"])
sp.rows(24, 5, ["j5.", ".4j"])
sp.put(28, 9, "e")
sp.write("spring_table")

# summer: a melon with a slice cut, blueberries, corn
su = table(("S", "t"))
for y in range(3, 12):
    for x in range(3, 14):
        dx, dy = (x - 8) / 5.2, (y - 7.5) / 4.4
        d = dx * dx + dy * dy
        if d > 1:
            continue
        ch = "n" if d > 0.8 else ("m" if dx < -0.25 and dy < 0 else "M" if (x + y // 2) % 3 else "n")
        su.put(x, y, ch)
su.rows(9, 4, ["F..", "fF.", "ffF", "ffF", "mMn"])  # the cut slice, its flesh and pips
su.put(10, 6, "K")
basket(su, 15, 23, 7, [(16, 5, [".bu.", "buuU", ".UU."]), (19, 4, [".bu.", "buuU", ".UU."]), (21, 6, ["bu", "uU"])])
for k, x in enumerate((25, 28, 31)):              # three ears of corn, their husks open, leaning on each other
    su.rows(x, 2 + k % 2, [".7.", "676", "676", "776", "877", "M87", "MM8", "jMM", ".jM"])
su.write("summer_table")

# winter: a pot of cocoa, two mugs, winter pears
wi = table(("R", "y"))
wi.rows(4, 2, ["..Z...", ".Z.Z..", "..Z...", "QPPPPQ", "PPPPPPQ", "PPPPPQ.Q", "PPPPPQ.Q", "PPPPPQQ", ".QQQQ.."])  # the pot, steam, a handle
for x0 in (13, 18):                               # two mugs of cocoa, steam curling
    wi.rows(x0, 4, [".Z..", "Z.Z.", "RRRR.", "RTTR.", "RyyRR", "RyyRy", "RyyRR", ".yy.."])
PEAR = [".e.", ".H.", "LLH", "LHH", "HHJ", ".J."]
basket(wi, 23, 32, 7, [(24, 2, PEAR), (27, 1, PEAR), (30, 2, PEAR)])
wi.write("winter_table")


# ---------------------------------------------------------------- the season's lanterns (home decorations)
def post(g):
    """The little wooden post and foot every lantern stands on (the lantern hangs from its arm)."""
    for y in range(9, 30):
        g.put(22, y, "r")
        g.put(23, y, "p")
    for x in range(14, 24):
        g.put(x, 8, "a" if x < 20 else "r")      # the arm
    g.put(14, 9, "e")                            # the hook
    g.rows(18, 29, ["KrrraaprK", "KpppppppK"])   # the foot
    g.rows(19, 31, ["EEEEEEE"])


def paper(g, light, body, shade, dark, cap=("%", "7", "6", "8")):
    """A round paper lantern hanging from the post's arm: a cap and foot, its body lit from the left, a rib down it."""
    c0, c1, c2, c3 = cap
    g.rows(10, 10, [
        "...KK...",
        "..%77%..",
        ".KxxxxK.".replace("x", light),
    ])
    body_rows = [
        f"K{light}{body}{body}{shade}{body}{shade}K",
        f"K{light}{body}{body}{shade}{body}{shade}{dark}K"[:9],
    ]
    for j in range(7):
        y = 13 + j
        half = [3, 4, 4, 4, 4, 4, 3][j]
        x0 = 14 - half
        x1 = 14 + half - 1
        for x in range(x0 - 1, x1 + 2):
            if x in (x0 - 1, x1 + 1):
                ch = "K"
            elif x == 14:
                ch = shade                      # the rib down its middle
            elif x <= x0:
                ch = light
            elif x >= x1 - 1:
                ch = dark if x == x1 else shade
            else:
                ch = body
            g.put(x, y, ch)
    g.rows(11, 20, [f".{c0}{c1}{c1}{c3}{c0}", f"..{c0}{c1}{c0}"])
    g.rows(13, 22, ["e", "8"])                   # the tassel's cord
    g.rows(12, 24, ["878", ".8."])
    del body_rows


def lantern(name, light, body, shade, dark, extra=None):
    g = Grid(32, 32)
    post(g)
    paper(g, light, body, shade, dark)
    if extra:
        extra(g)
    g.write(name)


def blossom(g):                                  # a sprig of blossom twined round the post
    for (x, y, ch) in ((21, 14, "e"), (21, 15, "e"), (20, 15, "2"), (21, 13, "1"), (24, 17, "e"), (24, 18, "2"), (25, 17, "1"),
                       (21, 20, "e"), (20, 21, "1"), (20, 20, "2"), (24, 23, "3"), (24, 22, "e")):
        g.put(x, y, ch)


def sun(g):                                      # a little sunflower at the post's foot
    for y in range(23, 29):
        g.put(25, y, "j")                        # its stem
    g.rows(24, 25, ["5j", ".5"])                 # a leaf
    for (x, y, ch) in ((25, 21, "6"), (24, 22, "6"), (26, 22, "7"), (25, 23, "7"), (24, 21, "7"), (26, 21, "6"), (24, 23, "8"),
                       (26, 23, "8"), (25, 22, "9")):
        g.put(x, y, ch)                          # its head: gold petals round a brown heart


def wheat(g):                                    # a tuft of wheat tied to the post's foot
    for (x, y, ch) in ((20, 25, "7"), (20, 26, "7"), (19, 24, "6"), (19, 25, "7"), (21, 24, "7"), (21, 23, "6"), (25, 25, "7"),
                       (25, 26, "8"), (26, 24, "6"), (26, 25, "7"), (24, 24, "7"), (24, 23, "6"), (20, 27, "e"), (25, 27, "e")):
        g.put(x, y, ch)


lantern("blossom_lantern", "1", "2", "3", "3", blossom)
lantern("sun_lantern", "6", "7", "8", "9", sun)
lantern("harvest_lantern", "c", "C", "o", "O", wheat)

# the stone snow lantern: a wide roof with snow on it, a light box with its window lit, a short leg on a round foot
sn = Grid(32, 32)
sn.rows(6, 4, [
    "......WWWWWWWWW.....",
    "...WWWWiWWWWWiWWWW..",
    ".KWWiiWWWWiiWWWWiWK.",
    "KvvvvvvvvvvvvvvvVVzK",
    ".KVVVVVVVVVVVVVVVzK.",
    "...KKKKKKKKKKKKKK...",
])
for y in range(10, 18):                          # the light box, its window glowing
    for x in range(10, 22):
        if x in (10, 21):
            ch = "K"
        elif 12 <= x <= 19 and 11 <= y <= 15:
            ch = "X" if (x < 16 and y < 14) else "6"
        elif x < 14:
            ch = "v"
        elif x > 18:
            ch = "z"
        else:
            ch = "V"
        sn.put(x, y, ch)
for x in range(10, 22):
    sn.put(x, 18, "K")
for x in (13, 16, 19):                           # the window's bars
    for y in range(11, 16):
        if x != 19:
            sn.put(x, y, "z")
sn.rows(13, 19, ["KvVVzK", "KvVVzK", "KvVVzK", "KvVVzK", "KvVVzK"])  # the leg
sn.rows(9, 24, [
    "..KKKKKKKKKK..",
    ".KvvvvVVVVzzK.",
    "KvvvvVVVVVVzzK",
    "KWWivVVVVVVzzK",
    ".KKKKKKKKKKKK.",
])
sn.rows(8, 29, ["EEEEEEEEEEEEEEEE"])
sn.write("snow_lantern")


# ---------------------------------------------------------------- the festival poles (12 x 48)
# (the owner, 2026-11-28, of the first placement: "It's like connecting from a tree to the house. It doesn't make any
# sense": the bunting now hangs between these poles, standing just behind the stalls and rising above their roofs, a
# paper lantern hung on each.) A thin wooden pole with a gold ball on top, a small pennant in the season's colours
# flying from it, the rope's knot where the bunting is tied (row 6), a block of wood at its foot.
def pole(name, lt, bd, dk):
    # (game/ART-STYLE.md, 2026-11-28: one #120c18 outline round the outside only, at least four shades, flecked grain)
    g = Grid(12, 48)
    g.rows(1, 0, [".@@@@.", "@6678@", "@7789@", ".@@@@."])          # the gold ball: lit at the top left
    for y in range(4, 44):                                        # the pole: its lit side and its shaded side, the
        lit = "q" if y % 7 == 3 else "w" if y % 11 == 6 else "a"  # grain flecked lighter and darker by turns
        shade = "p" if y % 5 == 1 else "e" if y % 13 == 9 else "r"
        g.rows(2, y, ["@" + lit + shade + "@"])
    g.rows(2, 4, ["@w"])                                          # (its lit top)
    g.rows(5, 5, ["@@@@@@"])                                      # the pennant: its top edge,
    g.rows(5, 6, ["@" + lt + bd + bd + bd + "@"])                 # its cloth narrowing to a point,
    g.rows(5, 7, ["@" + lt + bd + bd + "@"])
    g.rows(5, 8, ["@" + bd + dk + "@"])
    g.rows(5, 9, ["@" + dk + "@"])
    g.rows(5, 10, ["@@"])
    g.rows(1, 6, ["e"]); g.put(4, 6, "e")                         # the rope's knot round the pole
    g.rows(2, 7, ["@e"])
    g.put(4, 31, "e")                                             # a nick
    g.rows(0, 44, [".@@@@@@.", "@qwqqar@", "@arrrpp@", ".@EEEE@."])  # its foot: a block of wood
    g.write(name)


pole("pole_spring", "1", "2", "3")
pole("pole_summer", "A", "B", "D")
pole("pole_autumn", "c", "C", "o")
pole("pole_winter", "i", "I", "l")

print("ok")
