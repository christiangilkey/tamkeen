"""A busier festival day (the owner, 2026-11-28: "the festival should be even more visually distinct. There should be
more going on"). Hand-designed pixel plans in the festival's palette (seasons_festival.py, autumn_festival.py), every
pixel placed on purpose. Winter first, for the owner's look (the mock-up); the other seasons follow the same shapes.
Writes:
- fall_winter.txt (21 x 7): three snowflakes, 7 x 7 each (a big six-armed one, the same turned, a small one), that
  drift down over the square all day;
- snowman.txt (16 x 24): a snowman in a top hat with a holly band, coal eyes and buttons, a carrot nose, a red scarf
  and stick arms, standing on the grass;
- held_winter.txt (27 x 12): a sparkler a Muffle holds, three frames of 9 x 12 (its sparks fizzing);
- firework_winter.txt (105 x 21): a firework bursting over the rooftops at night, five frames of 21 x 21 (the spark,
  the burst opening, its rays at their widest, the sparks fading and falling), in ice blue, white and gold.
The treat carts, one a season, are in treat_carts.py (the owner, 2026-11-28: the first cart "doesn't follow the art
style"; redrawn to game/ART-STYLE.md, OK'd 2026-11-29).
The other seasons, the same shapes (the owner, 2026-11-28, of the winter mock-up: "looks good, go ahead"):
- fall_spring.txt (21 x 7): a blossom petal, the same petal turned, a whole blossom (pink, a gold heart);
- fall_summer.txt (28 x 7): a dandelion seed floating on its fluff, the same tilted, a small one, and a firefly (it
  glows over the square in the evening instead);
- fall_autumn.txt (21 x 7): a maple leaf, the same turned, a small gold leaf;
- held_spring.txt (33 x 34): a balloon on its string, three frames of 11 x 34 (in the middle, swayed right, swayed left);
- held_summer.txt (36 x 14): a pinwheel on its stick, four frames of 9 x 14 (its sails a quarter turn on each);
- held_autumn.txt (27 x 12): a paper lantern hung from a crooked stick, three frames of 9 x 12 (its flame flickering);
- flower_ring.txt (28 x 14): a ring of spring flowers laid on the grass, pink, white and gold among their leaves;
- sun_mosaic.txt (28 x 14): a round mosaic set in the grass for summer, a gold sun and its rays on sky-blue tiles inside
  a rim of pale stones;
- pumpkins.txt (24 x 18): a pile of pumpkins for autumn, a big one, a small one beside it and a gold squash in front;
- firework_spring.txt, firework_summer.txt, firework_autumn.txt (105 x 21): the firework in the season's colours.
"""
import math
from pathlib import Path

from seasons_festival import PAL as FEST_PAL

PAL = dict(FEST_PAL)
PAL["_"] = "#140a266e"  # the soft see-through shadow at the foot (the props' own)


class Grid:
    def __init__(self, w, h, pal=None):
        self.w, self.h, self.pal = w, h, pal or PAL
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
        lines = [f"# {name} (planned by hand: game/art-src/festival/plans/festival_busy.py)", f"SIZE {self.w} {self.h}"]
        lines += [f"{k}={self.pal[k]}" for k in self.pal if k in used]
        lines += ["".join(r) for r in self.g]
        Path(__file__).with_name(f"{name}.txt").write_bytes(("\n".join(lines) + "\n").encode("utf-8"))


def check(art, w, h):
    assert len(art) == h and all(len(r) == w for r in art), [len(r) for r in art]
    return art


# ---------------------------------------------------------------- snowflakes (7 x 7 each)
FLAKES = [
    check(["...W...",
           ".W.I.W.",
           "..IWI..",
           "WIWWWIW",
           "..IWI..",
           ".W.I.W.",
           "...W..."], 7, 7),
    check([".......",
           ".I.W.I.",
           "..WiW..",
           ".WiWiW.",
           "..WiW..",
           ".I.W.I.",
           "......."], 7, 7),
    check([".......",
           ".......",
           "...I...",
           "..IWI..",
           "...I...",
           ".......",
           "......."], 7, 7),
]


def fall_winter():
    g = Grid(21, 7)
    for k, art in enumerate(FLAKES):
        g.rows(k * 7, 0, art)
    g.write("fall_winter")


# ---------------------------------------------------------------- the snowman (16 x 24), to game/ART-STYLE.md
# (the owner, 2026-11-28: new art matches the original ground: the guide's SNOW ramp, one #120c18 outline round the
# outside only, lit from the top left, the head and body parted by shade, not lines; coal eyes, a carrot, a red scarf)
SNOW_PAL = {
    "O": "#120c18",
    "a": "#2a3460", "b": "#3c4c80", "c": "#5a6ea0", "d": "#7e94c0", "e": "#a8bedc", "f": "#cad8ec", "g": "#e6eef8",
    "h": "#ffffff",                                                   # SNOW (terrain.py)
    "1": "#1a1a26", "2": "#2a2a38", "3": "#3e3e4e", "4": "#565666",  # IRON: the hat, the coal
    "r": "#6c1424", "s": "#8c1c2a", "t": "#ac2a30", "u": "#c8443a", "v": "#de6a50",  # CLOTH: the scarf, the hat band
    "x": "#c25812", "y": "#ea8020", "z": "#ffaa3c",                  # ORANGE: the carrot
    "k": "#3e2820", "l": "#563828", "m": "#6e4a30",                  # BARK: the stick arms
    "_": "#140a266e",
}
SNOWMAN = check([
    "......OOOO......",  # 0 the hat
    ".....O4332O.....",  # 1
    ".....O3432O.....",  # 2
    ".....OvutsO.....",  # 3 its band
    "...O43333221O...",  # 4 the brim
    "....OddeeddcO...",  # 5 the brim's shade on the head
    "...OghgffeedO...",  # 6
    "...Oh2gff2edO...",  # 7 coal eyes
    "...OgfgzyyxdO...",  # 8 the carrot nose
    "...Ofg3f3edcO...",  # 9 a coal smile
    "....OefeddcO....",  # 10
    "...OvuuttssrO...",  # 11 the scarf
    "m..OusddddcbO..l",  # 12 its tail; the stick arms
    ".lOgusgffeedcOk.",  # 13
    "..OhgsrgfeedcO..",  # 14
    ".Ohggff2feeddcO.",  # 15 a coal button
    ".OghgffffeedcbO.",  # 16
    ".Oggfff2feedcbO.",  # 17 another
    ".OgfgffffedccbO.",  # 18
    ".OfgfffeeddcbaO.",  # 19
    "..OeffeeddccbO..",  # 20
    "...OddeddccbO...",  # 21
    "....OOOOOOOO__..",  # 22
    "...___________..",  # 23 its shadow
], 16, 24)


def snowman():
    g = Grid(16, 24, SNOW_PAL)
    g.rows(0, 0, SNOWMAN)
    g.write("snowman")


# ---------------------------------------------------------------- a sparkler (9 x 12, three frames)
SPARKS = [
    check(["....6....",
           ".6..W..6.",
           "...6W6...",
           "6.WWWWW.6",
           "...6W6...",
           ".6..W..6."], 9, 6),
    check([".6.....6.",
           "..6.6.6..",
           "...WWW...",
           ".6WWWWW6.",
           "...WWW...",
           "..6.6.6.."], 9, 6),
    check(["6...6...6",
           "...7.7...",
           ".7.W6W.7.",
           "...6W6...",
           ".7.W6W.7.",
           "...7.7..."], 9, 6),
]


def held_winter():
    g = Grid(27, 12)
    for k, art in enumerate(SPARKS):
        g.rows(k * 9, 0, art)
        for y in range(6, 12):  # the wire, held at its foot
            g.put(k * 9 + 4, y, "V" if y < 10 else "z")
    g.write("held_winter")


# ---------------------------------------------------------------- a firework (21 x 21, five frames)
def burst(name, core, mid, tip):
    g = Grid(105, 21)
    c = 10
    for k in range(5):
        x0 = k * 21
        if k == 0:  # the spark, rising into its burst
            g.rows(x0 + c - 1, c - 1, ["." + core + ".", core + "W" + core, "." + core + "."])
            continue
        r_in, r_out = [(1, 3), (2, 7), (5, 9), (7, 10)][k - 1]
        for a in range(12):  # twelve rays
            ang = a * math.pi / 6
            for r in range(r_in, r_out + 1):
                x, y = round(c + r * math.cos(ang)), round(c + r * math.sin(ang))
                if k == 4 and (r + a) % 2:
                    continue  # the fading sparks break up
                ch = tip if r >= r_out - 1 else mid if r >= r_in + 2 else core
                g.put(x0 + x, y + (1 if k == 4 and r > 8 else 0), ch)  # (the last ones drop)
        if k in (1, 2):
            g.put(x0 + c, c, "W")
    g.write(name)


def firework_winter():
    burst("firework_winter", "W", "i", "6")


# ================================================================ the other seasons
def fall(name, kinds):
    g = Grid(7 * len(kinds), 7)
    for k, art in enumerate(kinds):
        g.rows(k * 7, 0, check(art, 7, 7))
    g.write(name)


PETALS = [  # spring: a petal (its notched tip up), the same turned as it tumbles, a whole blossom
    [".......",
     "..1.1..",
     ".11211.",
     ".12221.",
     "..1223.",
     "...23..",
     "......."],
    [".......",
     "...1...",
     "...21..",
     "..122..",
     "..23...",
     "...3...",
     "......."],
    ["..111..",
     "..121..",
     "1122211",
     "1226221",
     ".12221.",
     ".12.21.",
     ".11.13."],
]
FLUFF = [  # summer: a dandelion seed under its fluff, the same tilted, a small one; and a firefly (the evening's)
    ["h..W..h",
     ".W.W.W.",
     "..WWW..",
     "...k...",
     "...k...",
     "...q...",
     "......."],
    ["h.W....",
     ".WWW...",
     "WWW....",
     "...k...",
     "....k..",
     ".....q.",
     "......."],
    [".......",
     ".......",
     "..h.h..",
     "...W...",
     "...k...",
     "...q...",
     "......."],
    [".......",
     ".......",
     "...X...",
     "..X6X..",
     "...X...",
     ".......",
     "......."],
]
LEAVES = [  # autumn: a maple leaf, the same turned, a small gold leaf
    ["...c...",
     "c.ccC.C",
     "cccCCCC",
     ".cCCCo.",
     "..CoO..",
     "...O...",
     "...r..."],
    [".......",
     "...c...",
     "..ccC..",
     "..cCC..",
     "...CO..",
     "....O..",
     ".....r."],
    [".......",
     ".......",
     "...67..",
     "..678..",
     "..78...",
     ".9.....",
     "......."],
]


# ---------------------------------------------------------------- what the guests hold
BALLOON_PAL = {"O": "#120c18", "1": "#fcd0dc", "2": "#f08cac", "3": "#c4507a", "4": "#7a2458", "W": "#ffffff",
               "x": "#bcb2b2"}
BALLOON = check([  # pink, lit from the top left (a gleam), its deep shade at the lower right, a knot at its foot
    "...OOOOO...",
    "..O11122O..",
    ".O11W1222O.",
    ".O1W11223O.",
    ".O1111223O.",
    ".O1112233O.",
    ".O1122334O.",
    "..O12334O..",
    "...O234O...",
    "....O4O....",
    ".....O.....",
    "....O.O....",
], 11, 12)


def held_spring():
    g = Grid(33, 34, BALLOON_PAL)
    for k, sway in enumerate((0, 1, -1)):  # in the middle, swayed right, swayed left
        g.rows(k * 11 + sway, 0, BALLOON)
        for y in range(12, 34):  # its string, bending back to the hand
            g.put(k * 11 + 5 + (sway if y < 20 else 0), y, "x")
    g.write("held_spring")


PINWHEEL = check([  # four sails round the pin, each curling the same way: red, sky blue, gold, cream
    "...A...",
    "...AB..",
    ".kkAB..",
    "hhhxSSS",
    "..76tt.",
    "..76...",
    "...6...",
], 7, 7)


def turned(art):
    """The art a quarter turn clockwise (the sails' next place as it spins)."""
    n = len(art)
    return ["".join(art[n - 1 - i][j] for i in range(n)) for j in range(n)]


def held_summer():
    g = Grid(36, 14)
    art = PINWHEEL
    for k in range(4):
        for y in range(7, 14):  # the stick, held at its foot
            g.put(k * 9 + 4, y, "a" if y < 13 else "r")
        g.rows(k * 9 + 1, 0, art)
        art = turned(art)
    g.write("held_summer")


STICK_PAL = {"O": "#120c18", "2": "#84340c", "3": "#c25812", "4": "#ea8020", "5": "#ffaa3c",  # ORANGE: the paper
             "y": "#ffb83a", "g": "#ffe88a", "G": "#fffbe0",                                   # GLOW: its flame
             "k": "#3e2820", "l": "#563828", "m": "#6e4a30", "e": "#46291a"}                   # BARK: the stick
STICK_LANTERN = check([  # a paper lantern hung from a crooked stick (the stick lit and shaded by turns)
    "...mmm...",
    "..m...l..",
    "..m...e..",
    "..l..OOO.",
    "..m.O543O",
    "..l.O5g3O",
    "..m.O4y3O",
    "..l.O432O",
    "..m..OOO.",
    "..l......",
    "..m......",
    "..k......",
], 9, 12)
FLAME = [{(6, 5): "g", (6, 6): "y"}, {(6, 5): "G", (6, 6): "g"}, {(6, 5): "y", (6, 6): "g"}]  # (its flame, flickering)


def held_autumn():
    g = Grid(27, 12, STICK_PAL)
    for k, flame in enumerate(FLAME):
        g.rows(k * 9, 0, STICK_LANTERN)
        for (x, y), ch in flame.items():
            g.put(k * 9 + x, y, ch)
    g.write("held_autumn")


# ---------------------------------------------------------------- the season's decoration on the grass
def ellipse(x, y, cx=13.5, cy=6.5, rx=13.5, ry=6.5):
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2


RING_PAL = {"E": "#1a4a30", "G": "#246236", "D": "#317c3c", "M": "#469644", "F": "#66b04e", "L": "#92ca62",  # LEAF
            "1": "#fcd0dc", "2": "#f08cac", "h": "#f2ece2", "k": "#dcd4cc", "6": "#fce47c", "7": "#d8aa30",
            "8": "#b48420"}


def flower_ring():
    g = Grid(28, 14, RING_PAL)
    for y in range(14):
        for x in range(28):
            if ellipse(x, y) > 1 or ellipse(x, y, rx=6.6, ry=2.2) <= 1:
                continue  # (outside the ring, or the grass in its middle)
            if ellipse(x, y, rx=12.6, ry=5.7) > 1 or ellipse(x, y, rx=7.6, ry=3.0) <= 1:
                g.put(x, y, "E")  # its leaves' dark edge, in and out
            elif y < 7:  # the leaves (the guide's LEAF ramp): lit on the far side, flecked lighter
                g.put(x, y, "L" if (x * 3 + y) % 11 == 0 else "F" if (x * 5 + y * 3) % 7 == 0 else "M")
            else:  # shaded on the near side, flecked darker
                g.put(x, y, "G" if (x * 5 + y * 3) % 6 == 0 else "D")
    PETAL_SHADE = {"1": "2", "h": "k", "6": "7"}
    HEART = {"1": "6", "h": "7", "6": "8"}
    colours = ["1", "h", "6", "1", "h", "1", "6"]
    for k in range(14):  # fourteen flowers round it: four petals round a heart, the near petal in shade, a leaf's
        ang = 2 * math.pi * k / 14  # shade under it to the lower right
        x, y = round(13.5 + 10.2 * math.cos(ang)), round(6.5 + 4.3 * math.sin(ang))
        petal = colours[k % len(colours)]
        g.put(x + 1, y + 1, "G")
        g.put(x, y, HEART[petal])
        for (dx, dy) in ((-1, 0), (1, 0), (0, -1)):
            g.put(x + dx, y + dy, petal)
        g.put(x, y + 1, PETAL_SHADE[petal])
    g.write("flower_ring")


MOSAIC_PAL = {"v": "#d2d0dc", "V": "#aaa8b8", "Z": "#868298", "z": "#625e78",   # RIM_STONE (terrain.py)
              "s": "#b0d0f8", "S": "#7eaae8", "T": "#5488d4",                   # BLUE (village_props.py)
              "6": "#fce47c", "7": "#f0cc4a", "8": "#d8aa30", "9": "#b48420"}   # GOLD (props_more.py)


def sun_mosaic():
    g = Grid(28, 14, MOSAIC_PAL)
    for y in range(14):
        for x in range(28):
            e = ellipse(x, y)
            if e > 1:
                continue
            ang = math.atan2((y - 6.5) * 2.08, x - 13.5)
            lit = y < 7
            if e > 0.9 or (e > 0.66 and e <= 0.72):
                g.put(x, y, "z")  # the dark seams round the rim, in and out
            elif e > 0.72:  # the rim's pale stones, a seam between them every few; lit far side, shaded near side
                seam = round(math.degrees(ang) + 180) % 30 < 4
                g.put(x, y, "z" if seam else ("V" if (x + y) % 5 == 0 else "v") if lit else ("Z" if (x + y) % 4 == 0 else "V"))
            elif e > 0.13:  # the sky-blue tiles and the sun's eight rays across them, long and short by turns
                long_ray = abs(math.sin(2 * ang)) < 0.22 and e < 0.62
                short_ray = abs(math.cos(2 * ang)) < 0.2 and e < 0.4
                if long_ray or short_ray:
                    g.put(x, y, "6" if lit else "7")
                else:
                    g.put(x, y, ("S" if (x + 2 * y) % 5 == 0 else "s") if lit else ("T" if (x + 2 * y) % 5 == 0 else "S"))
            else:  # the sun, a ring round its face, lit at the top left
                g.put(x, y, ("9" if not lit else "8") if e > 0.09 else ("6" if (x - 13.5) + (y - 6.5) * 2 < 1.5 else "7"))
    g.write("sun_mosaic")


PUMPKIN_PAL = {
    "O": "#120c18",
    "1": "#4a1c08", "2": "#84340c", "3": "#c25812", "4": "#ea8020", "5": "#ffaa3c", "6": "#ffd47a",  # ORANGE
    "a": "#5e3a0e", "b": "#8a5c16", "c": "#b48420", "d": "#d8aa30", "e": "#f0cc4a", "f": "#fce47c",  # GOLD
    "p": "#3e2820", "q": "#563828", "w": "#6e4a30",                                                   # BARK
    "m": "#1a4a30", "n": "#246236", "o": "#317c3c",                                                   # LEAF
    "_": "#140a266e",
}
BIG_PUMPKIN = check([  # its stem and a leaf, lit from the top left, its ribs creases a shade darker
    ".....OO.....",
    "....OwqO.OO.",
    "....OwpOonmO",
    "..OOOqpOOOO.",
    ".O56355344O.",
    "O5653543443O",
    "O5543442432O",
    "O4542432332O",
    "O4432432321O",
    ".O33233221O.",
    "..O223211O..",
    "...OOOOOO...",
], 12, 12)
SQUASH = check([  # a small pumpkin
    "....OO...",
    "..OOqpOO.",
    ".O563544O",
    "O5653543O",
    "O4542443O",
    "O4432332O",
    ".O332211O",
    "..OOOOOO.",
], 9, 8)
DARKER = {"6": "4", "5": "3", "4": "2", "3": "2", "2": "1", "1": "1", "f": "d", "e": "c", "d": "b", "c": "b", "b": "a",
          "a": "a", "w": "q", "q": "p", "p": "p", "o": "n", "n": "m", "m": "m"}


def in_front(g, x0, y0, art):
    """Draw a part in front of what is there: where its outline would cross the part behind, that part takes a shade
    instead (the guide: no dark lines inside a shape, parts parted by shade)."""
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            x, y = x0 + i, y0 + j
            if ch == "O" and 0 <= x < g.w and 0 <= y < g.h and g.g[y][x] in DARKER:
                g.put(x, y, DARKER[g.g[y][x]])
            else:
                g.put(x, y, ch)


def pumpkins():
    g = Grid(24, 18, PUMPKIN_PAL)
    for y, x0, x1 in ((13, 9, 15), (15, 16, 24), (17, 2, 10)):  # their shadows on the grass, to the lower right
        for x in range(x0, x1):
            g.put(x, y, "_")
    g.rows(4, 1, BIG_PUMPKIN)
    in_front(g, 14, 7, SQUASH)
    gold = {"6": "f", "5": "e", "4": "d", "3": "c", "2": "b", "1": "a"}
    in_front(g, 0, 9, ["".join(gold.get(ch, ch) for ch in row) for row in SQUASH])
    g.write("pumpkins")


def other_seasons():
    fall("fall_spring", PETALS)
    fall("fall_summer", FLUFF)
    fall("fall_autumn", LEAVES)
    held_spring()
    held_summer()
    held_autumn()
    flower_ring()
    sun_mosaic()
    pumpkins()
    burst("firework_spring", "W", "1", "2")
    burst("firework_summer", "W", "6", "A")
    burst("firework_autumn", "6", "c", "B")


if __name__ == "__main__":
    fall_winter()
    snowman()
    held_winter()
    firework_winter()
    other_seasons()
