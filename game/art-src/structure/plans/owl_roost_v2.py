"""The Owl Roost (the Memory Stone's new look: the owner, 2026-11-29, "I like the owl roost"; the building's id stays
memory_stone), tiers 1-3 (32 x 32, 32 x 32, 48 x 48), drawn by hand to game/ART-STYLE.md. Tier 1: a plank perch post
with one wise tawny owl; tier 2: a crossbar perch with ivy and a second, grey owl; tier 3: a little plank owl house with
a shingled roof, the tawny owl peeking out of the round door, the grey owl on an arm beside it and an iron lantern
hanging under the arm. The owls: big round gold eyes with a glint, ear tufts, a pale face disc, a speckled chest,
lit on the upper left. One #120c18 outline round the outside only, the see-through ground shadow to the lower right.
Every row is typed here by hand; the grey owl is the tawny one in the grey ramp.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "farm" / "plans"))
from v2grid import Grid, OUTLINE, SHADOW  # noqa: E402

PAL = {"O": OUTLINE, "S": SHADOW, "Y": "#ffd6785a",
       "A": "#1e120e", "B": "#2e1c14", "C": "#46291a", "D": "#5e3a22", "E": "#7a4e2c", "F": "#966636", "G": "#b28048",
       "H": "#cc9e62", "I": "#e2bc84",
       "a": "#2e1a1e", "b": "#4a2c22", "c": "#6e4430", "d": "#93603e", "e": "#b8844e", "f": "#d4a868", "g": "#ecd29a",
       "h": "#fbf0d0",
       "3": "#403840", "4": "#564c54", "5": "#6e6268", "6": "#887a7e", "7": "#a29496", "8": "#bcaeac", "9": "#d6c8c0",
       "0": "#eee4dc",
       "k": "#f0b030", "p": "#1a1020", "w": "#ffffff", "y": "#e0b040", "z": "#8a5c16",
       "L": "#317c3c", "M": "#469644", "N": "#66b04e", "P": "#92ca62",
       "r": "#3e1414", "s": "#5c1e18", "t": "#7c2c1e", "u": "#9a3e26", "v": "#b45430", "x": "#cc6e40", "X": "#e08e58",
       "q": "#fff0b8", "Q": "#f8c868", "j": "#e09a34", "l": "#565666", "m": "#727282", "n": "#9496a2"}

OWL = [  # 13 x 13: tufts, a face disc with darker rims round big round eyes (glint, iris, pupil), beak, speckled
    "..O.......O..",  # chest, wings in shade at the sides
    ".OdO.....OcO.",
    ".OedOOOOOdcO.",
    "OefgggggggdcO",
    "OfdddgfgdddcO",
    "OgwkkghgwkkcO",
    "OgkpkgygkpkcO",
    "OfkkkgzgkkkcO",
    "OeddfgggfddbO",
    "OdgfgegegfdbO",
    "OcgefefefedbO",
    ".OcdfefedcbO.",
    "..OcddedcbO..",
]
GREY = str.maketrans("abcdefgh", "34567890")
OWL_GREY = [r.translate(GREY) for r in OWL]
CLAWS = "....yy.yy...."
TUFT = ["P.", "NM", "LS"]
for part in (OWL,):
    assert len({len(r) for r in part}) == 1


def plant(t, x0, y0, part):
    """A tuft, a mote or a shadow: those only fall on the grass."""
    for j, row in enumerate(part):
        for i, ch in enumerate(row):
            if ch in "SY" and t.g[y0 + j][x0 + i] != ".":
                continue
            t.put(x0 + i, y0 + j, ch)


def claws(t, x0, y):
    for i, ch in enumerate(CLAWS):
        if ch != ".":
            t.put(x0 + i, y, ch)


def post(t, x0, y0, rows, grain):
    """A plank post 5 wide from row y0, `rows` rows of grain, its foot outlined."""
    for j in range(rows):
        t.rows(x0, y0 + j, ["O" + grain[j % len(grain)] + "O"])
    t.rows(x0, y0 + rows, ["OOOOO"])


GRAIN = ["GFE", "HFE", "GFD", "GEE", "HFE", "GFE", "GED", "HGE", "GFE", "GFD", "HFE", "GEE", "FED", "FDC", "EDC"]


def shadow(t, x, y0, y1):
    for y in range(y0, y1 + 1):
        plant(t, x, y, ["S"])
        if y >= y0 + 2:
            plant(t, x + 1, y, ["S"])


# ---------------------------------------------------------------- tier 1: one owl on a perch post
t = Grid(32, 32, PAL)
post(t, 13, 21, 10, GRAIN[5:])
t.rows(10, 17, ["OIHIHIHHGGO",   # the perch block: its lit top under the owl, a front, a bottom in shade on the post
                "OGHGGFGFFEO",
                "OEDEDDCDCBO",
                ".OOOCBBOOO."])
t.rows(9, 4, OWL)
claws(t, 9, 17)
shadow(t, 18, 26, 31)
plant(t, 7, 29, TUFT)
plant(t, 21, 29, ["N", "M"])
t.write("owl_roost_1_v2", HERE)

# ---------------------------------------------------------------- tier 2: two owls on a crossbar, ivy on the perch
t = Grid(32, 32, PAL)
post(t, 14, 19, 12, GRAIN)
t.rows(1, 16, ["O" + "IHIHHGIHGHGGHGGFGGFGFFGFFEFE" + "O",
               "O" + "GFGFFEGFEFEEFEEDEEDEDDEDDCDC" + "O",
               "O" * 14 + "CBB" + "O" * 13])
t.rows(1, 3, OWL)
t.rows(18, 3, OWL_GREY)
claws(t, 1, 16)
claws(t, 18, 16)
for x, y, ch in ((15, 21, "N"), (16, 22, "M"), (15, 23, "P"), (16, 25, "N"), (15, 26, "M"), (16, 28, "L"),
                 (3, 17, "N"), (4, 17, "M"), (27, 17, "M"), (28, 17, "N"), (29, 17, "L"), (12, 17, "P")):
    t.put(x, y, ch)
shadow(t, 19, 25, 31)
plant(t, 9, 29, TUFT)
t.write("owl_roost_2_v2", HERE)

# ---------------------------------------------------------------- tier 3: the owl house, the grey owl on its arm, a lantern
t = Grid(48, 48, PAL)
ROOF = [  # rows 3-15: a shingled gable, lit on the left, the eave's underside dark along the bottom
    "Xxv",
    "XXxvu",
    "xXxvxvu",
    "XxvXxvuvt",
    "xvXxvuxvutu",
    "XxvXxvuxvutvt",
    "vXxvXxvuxvutvts",
    "XxvXxvuxvutvutsts",
    "xvXxvuXvuxvutvutsts",
    "XxvXxvuxvutvutsutstsr",
    "xvXxvuXvuxvutvutsutstsr",
    "tststsststsrstsrsrsrsrsrr",
]
t.rows(19, 3, ["OOO"])
for j, inner in enumerate(ROOF[:-1]):
    t.rows(20 - 1 - len(inner) // 2, 4 + j, ["O" + inner + "O"])
t.rows(7, 15, ["O" + ROOF[-1][:25] + "O"])
WALL = [  # rows 16-31, x 10-30: plank boards (a lit edge, three boards' shades, dark gaps), shade under the eave
    "BCBBCBBCBBCBBCBBCBBCB",
    "IHGFCGGFCGFECFFECFEDD",
    "IHGFCGFFCGFECFEECFEDD",
    "IGHFCGGFCFFECFFECEEDD",
    "IHGFCGGFCGFECFFECFEDD",
    "IHGECGFFCGFECFEECFDDD",
    "IHGFCGGFCGEECFFECFEDD",
    "IGHFCGGFCGFECFFECFEDC",
    "IHGFCGFFCGFECFEECFEDD",
    "IHGFCGGFCGFECFFECEEDD",
    "IHFFCGGFCGFECFFECFEDD",
    "IHGFCGGFCGFDCFFECFEDD",
    "IHGFCGFFCGFECFEECFEDC",
    "IGGFCGGFCFFECFFECFEDD",
    "IHGFCGGFCGFECFFECFDDD",
    "HGFECFFECFEDCEEDCEDCC",
]
for j, r in enumerate(WALL):
    t.rows(9, 16 + j, ["O" + r + "O"])
t.rows(9, 32, ["O" * 10 + "CBB" + "O" * 10])
t.rows(17, 19, [  # the round door, the tawny owl peeking out (real hole: the darkest wood, not the outline colour)
    "..BAB..",
    ".BAAAB.",
    "BAdgdAB",
    "BwkgwkB",
    "BkpykpB",
    ".BgzgB.",
    "..BdB..",
])
t.rows(19, 27, ["IHG", "CCB"])           # the peg under the door
post(t, 18, 33, 14, GRAIN)
t.rows(23, 33, ["O" * 12 + "." * 9 + "OOO"])          # the arm: its top edge where the owl doesn't sit on it
t.rows(23, 34, ["H" + "IHIHHGIHGHGGHGGFGGFGFF" + "O"])
t.rows(23, 35, ["F" + "GFGFFEGFEFEEFEEDEEDEDD" + "O"])
t.rows(23, 36, ["O" * 24])
for x in range(23, 32):                  # under the house the arm's top is in its shade (no second outline)
    t.put(x, 33, "C" if x % 3 else "B")
t.put(22, 34, "H")
t.put(22, 35, "F")
t.rows(33, 21, OWL_GREY)
claws(t, 33, 34)
t.put(40, 37, "l")                       # the lantern's hook, then the lantern under the arm
t.rows(37, 38, ["..OOO..",
                ".OnmlO.",
                "OnqQjlO",
                "OnqqQlO",
                "OmqQjlO",
                "OnQQjlO",
                ".OmmlO.",
                "..OOO.."])
shadow(t, 23, 37, 47)
plant(t, 2, 45, TUFT)
plant(t, 28, 45, TUFT)
for x, y in ((35, 40), (45, 41), (36, 46), (46, 45), (44, 38)):
    plant(t, x, y, ["Y"])
t.write("owl_roost_3_v2", HERE)
