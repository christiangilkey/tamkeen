"""The Page Lantern, tiers 1-3 (32 x 32, 32 x 32, 48 x 48), redrawn by hand to game/ART-STYLE.md: paper lanterns lit
from inside (the PAPER ramp at their edges, the warm LANTERN_GLOW in the middle, a darker band at each rib, the left
side lit and the right in shade), wooden caps and a gold tassel. Tier 1: one lantern hanging from a plank post's arm;
tier 2: two from a crossbar, the post standing on a stack of three books (cloth covers, cream page edges); tier 3:
three on an iron post with a crossbar, an iron block at its foot and four books beside it. A few see-through motes of
glow float round the lanterns. One #120c18 outline round the outside only, the ground shadow to the lower right. Every
row is typed here by hand; the lanterns and the book stack are reused between the tiers.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "farm" / "plans"))
from v2grid import Grid, OUTLINE, SHADOW  # noqa: E402

PAL = {"O": OUTLINE, "S": SHADOW, "Y": "#ffd6785a",
       "1": "#5e564c", "2": "#847a6c", "3": "#aca08c", "4": "#d0c6ae", "5": "#ece4cc", "6": "#fcf8ea",
       "a": "#a8601a", "b": "#e09a34", "c": "#f8c868", "d": "#fff0b8",
       "A": "#1e120e", "B": "#2e1c14", "C": "#46291a", "D": "#5e3a22", "E": "#7a4e2c", "F": "#966636", "G": "#b28048",
       "H": "#cc9e62",
       "i": "#1a1a26", "j": "#2a2a38", "k": "#3e3e4e", "l": "#565666", "m": "#727282", "n": "#9496a2", "o": "#bcbec6",
       "q": "#6c1424", "r": "#ac2a30", "s": "#de6a50", "u": "#142250", "v": "#2a4c98", "w": "#5488d4",
       "x": "#246236", "y": "#469644", "z": "#92ca62", "e": "#8a5c16", "f": "#d8aa30", "g": "#fce47c"}

LANTERN_S = [  # 11 x 14: cap, paper with two ribs, foot, tassel
    "...OOOOO...",
    "..OGHGFEO..",
    ".O65ddc43O.",
    "O65ddcc432O",
    "O543ccb321O",
    "O65dddc432O",
    "O6dddccb32O",
    "O543cbb321O",
    "O65ddcb432O",
    ".O5dccb32O.",
    "..OEFDCBO..",
    "...OOeOO...",
    "....OfO....",
    "....OOO....",
]
LANTERN_L = [  # 13 x 17: the same, bigger, three ribs
    "...OOOOOOO...",
    "..OGHGGFEDO..",
    ".O655ddc432O.",
    "O65ddddcc432O",
    "O543cccbb321O",
    "O65dddccc432O",
    "O6ddddccb432O",
    "O543ccbbb321O",
    "O65ddcccb432O",
    "O65dddccb431O",
    "O543cbbba321O",
    ".O65dccb432O.",
    "..OEFEDCBAO..",
    "...OOOeOOO...",
    ".....OfO.....",
    ".....OeO.....",
    ".....OOO.....",
]
BOOKS = [  # 17 x 9: green on blue on red, each a cover row and a row of cream page edges, the stack stepping
    "...OOOOOOOOOOOOO.",
    "...OzzyzyyxyxyxO.",
    "..OO65656555454O.",
    "..OwwvwvvuvvuvuO.",
    ".OO656565565454O.",
    ".OssrsrrqrrqrqOO.",
    ".O665656555444O..",
    ".OrqrqrqqqqqqqO..",
    ".OOOOOOOOOOOOOO..",
]
BOOK_GOLD = [  # 17 x 2, over the stack's top in tier 3 (a fourth, gold-covered book)
    "....OOOOOOOOOOOO.",
    "....OggfgffeffeO.",
]
for part in (LANTERN_S, LANTERN_L, BOOKS, BOOK_GOLD):
    assert len({len(r) for r in part}) == 1, [len(r) for r in part]

PLANK_POST = ["GFE", "HFE", "GFD", "GEE", "HFE", "GFE", "GED", "HGE", "GFE", "GFD", "HFE", "GEE", "GFE", "HFD",
              "GFE", "GEE", "HFE", "GFD", "GFE", "HFE", "GED", "FED", "FDC", "EDC"]
IRON_POST = ["onm", "nml", "onl", "nmm", "onm", "nml", "nnl", "onm", "nml", "onl", "nmm", "onm", "nml", "nnl",
             "onm", "nml", "onl", "nmm", "onm", "nml", "nnl", "onm", "mlk", "mlk", "lkj", "lkj", "lkj"]
TUFT = ["z.", "yx", "xS"]


def plant(t, x0, y0, part):
    """A tuft or a mote: a shadow or a mote only falls on the grass."""
    for j, row in enumerate(part):
        for i, ch in enumerate(row):
            if ch in "SY" and t.g[y0 + j][x0 + i] != ".":
                continue
            t.put(x0 + i, y0 + j, ch)


def motes(t, spots):
    for x, y in spots:
        plant(t, x, y, ["Y"])


def seam(t, y, shade, xs):
    """Where one part stands on or hangs from another along row y, the outline between them becomes a step in shade."""
    for x in xs:
        if t.g[y][x] == "O" and t.g[y - 1][x] not in ".O" and t.g[y + 1][x] not in ".OS":
            t.put(x, y, shade)


def shadow(t, x, y0, y1):
    for y in range(y0, y1 + 1):
        plant(t, x, y, ["S"])
        if y >= y0 + 2:
            plant(t, x + 1, y, ["S"])


# ---------------------------------------------------------------- tier 1: one lantern on a post's arm
t = Grid(32, 32, PAL)
t.rows(15, 8, ["OOOOO"])
for j in range(22):
    t.rows(15, 9 + j, ["O" + PLANK_POST[j] + "O"])
t.rows(15, 31, ["OOOOO"])
t.rows(6, 9, ["OOOOOOOOOO", "OHGHGGFGFF", "OOOOOOOOOO"])  # the arm, into the post
t.put(8, 12, "C")                                          # the cord
t.put(8, 11, "C")
t.rows(3, 13, LANTERN_S)
shadow(t, 20, 26, 31)
plant(t, 23, 29, TUFT)
motes(t, [(2, 16), (1, 21), (14, 18), (12, 28), (4, 29), (9, 30)])
t.write("page_lantern_1_v2", HERE)

# ---------------------------------------------------------------- tier 2: two lanterns, the post on a stack of books
t = Grid(32, 32, PAL)
t.rows(1, 3, ["O" * 30,
              "O" + "HGHGGHGGFG" + "GFGFFGFFEF" + "FEFEEFEE" + "O",
              "O" * 30])
for j in range(17):
    t.rows(13, 6 + j, ["O" + PLANK_POST[j + 3] + "O"])
seam(t, 5, "D", range(14, 17))
t.put(6, 6, "C")
t.put(24, 6, "C")
t.put(6, 5, "C")
t.put(24, 5, "C")
t.rows(1, 7, LANTERN_S)
t.rows(19, 7, LANTERN_S)
t.rows(7, 23, BOOKS)
seam(t, 23, "C", range(14, 17))
shadow(t, 23, 27, 31)
motes(t, [(0, 10), (12, 14), (30, 11), (18, 17), (1, 22), (29, 22), (4, 26)])
t.write("page_lantern_2_v2", HERE)

# ---------------------------------------------------------------- tier 3: three lanterns on an iron post, books beside it
t = Grid(48, 48, PAL)
for j in range(27):
    t.rows(22, 14 + j, ["O" + IRON_POST[j] + "O"])
t.rows(18, 0, LANTERN_L[:14])                               # the top lantern sits on the post (no tassel)
seam(t, 13, "B", range(23, 26))
t.rows(8, 16, ["O" * 33,
               "O" + "onononnmnm" + "nmnmmlmmlm" + "mlmllkllk" + "kj" + "O",
               "O" * 33])
seam(t, 16, "n", range(23, 26))
seam(t, 18, "i", range(23, 26))
t.put(14, 19, "k")
t.put(34, 19, "k")
t.put(14, 18, "j")
t.put(34, 18, "j")
t.rows(8, 20, LANTERN_L)
t.rows(28, 20, LANTERN_L)
t.rows(17, 41, ["OOOOOOOOOOOOO",                            # the iron block at the post's foot
                "OononnmnmmlmO",
                "OmlmllklkkjkO",
                "OlmlkllkkjkjO",
                "OlkllkkjkjjiO",
                "OkkjkjjijiiiO",
                ".OOOOOOOOOOO."])
seam(t, 41, "i", range(23, 26))
t.rows(31, 39, BOOKS)
t.rows(31, 37, BOOK_GOLD)
t.rows(31, 39, ["....OeefeeefeeeO."])                       # the gold book's page edge over the green one's top
shadow(t, 30, 43, 47)
plant(t, 0, 45, TUFT)
motes(t, [(6, 23), (4, 30), (21, 27), (27, 33), (42, 24), (43, 31), (16, 4), (32, 6), (7, 38)])
t.write("page_lantern_3_v2", HERE)
