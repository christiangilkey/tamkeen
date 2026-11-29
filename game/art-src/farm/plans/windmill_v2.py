"""The windmill (48 x 64), redrawn by hand to game/ART-STYLE.md: a tapering plastered tower (ROCK greys, shaded like a
cylinder lit from the left, specks of plaster), a shingled red cap (ROOF) casting its shade on the tower's top, an
arched plank door with a brass handle (PLANK), a small window with a lit sill, four sails (a wooden spar, cream cloth
(CANVAS) in a wooden lattice; the lower two a shade darker) on a wooden hub. One #120c18 outline round the outside;
the door and window sit in the ramp's darkest shade, not the outline; the ground shadow to the lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "2": "#241c2c", "3": "#342a3c", "4": "#463a4e", "5": "#5a4c60", "6": "#706070", "7": "#8a7a86", "8": "#a8989e",
       "9": "#c8b8b4", "w": "#e2d6cc",
       "Z": "#260c10", "A": "#3e1414", "B": "#5c1e18", "C": "#7c2c1e", "D": "#9a3e26", "E": "#b45430", "F": "#cc6e40",
       "T": "#e08e58",
       "J": "#2e1c14", "K": "#46291a", "L": "#5e3a22", "M": "#7a4e2c", "N": "#966636", "P": "#b28048", "W": "#d8aa30",
       "r": "#bcb2b2", "s": "#dcd4cc", "t": "#f2ece2",
       "a": "#142250", "b": "#1e3474", "c": "#2a4c98", "d": "#7eaae8"}
g = Grid(48, 64, PAL)

# the tower: (first row, last row, outline columns, the plaster rows typed for that width)
TOWER = [
    (25, 30, 17, 30, ["898777666544", "989767665543", "887776656544", "988767666443"]),
    (31, 37, 16, 31, ["89877766665443", "98787676656544", "88977666566443", "98877667665543"]),
    (38, 45, 15, 32, ["8987776666655443", "9878767666565544", "8897766766656443", "9887767666665543"]),
    (46, 53, 14, 33, ["898777666766655443", "987876766666565544", "889776676666556443", "988776676766665543"]),
    (54, 61, 13, 34, ["89877766676666655443", "98787676666766565544", "88977667666666556443", "98877667676666665543"]),
]
PALE = str.maketrans("456789", "56789w")  # (the plaster a step paler than the ramp's middle)
k = 0
for y0, y1, L, R, rows in TOWER:
    for y in range(y0, y1 + 1):
        g.rows(0, y, ["." * L + "O" + rows[k % 4].translate(PALE) + "O" + "." * (47 - R)])
        k += 1
g.rows(0, 62, ["." * 13 + "O" * 22 + "." * 13])
g.rows(15, 63, ["S" * 26])
for y in range(56, 63):
    g.put(35, y, "S")
g.put(36, 62, "S")

# the cap: shingles, lit on the left, its eave's shade on the tower's top
g.rows(0, 11, [
    "." * 23 + "OO" + "." * 23,
    "." * 22 + "OTFO" + "." * 22,
    "." * 21 + "OTFEEO" + "." * 21,
    "." * 20 + "OTTFEEDO" + "." * 20,
    "." * 19 + "O" + "TFTFEEDC" + "O" + "." * 19,
    "." * 18 + "O" + "FTFFEEDDCB" + "O" + "." * 18,
    "." * 17 + "O" + "DEDDCDCCBCBA" + "O" + "." * 17,
    "." * 16 + "O" + "TFFEFEEDEDCCCB" + "O" + "." * 16,
    "." * 16 + "O" + "FTFEFEEDEDDCCB" + "O" + "." * 16,
    "." * 15 + "O" + "TFFEFEEDEEDDCDCB" + "O" + "." * 15,
    "." * 15 + "O" + "DCDDCDCCBCCBCBBA" + "O" + "." * 15,
    "." * 15 + "O" + "FEFEEDEDDCDCCBCB" + "O" + "." * 15,
    "." * 15 + "O" + "CBCBBABBABAAZAZZ" + "O" + "." * 15,
    "." * 15 + "OOO" + "323333343334" + "OOO" + "." * 15,
])

# the door and the window, set into the plaster in deep shade
g.rows(20, 52, ["..2222..", ".2KLMK2.", "2KLMNLK2", "2LMNMLK2", "2LMNMLK2", "2LMNWLK2", "2LMNMLK2", "2KMNMLK2",
                "2LMNMKK2", "28777662"])
g.rows(22, 33, ["22222", "2dcb2", "2cbb2", "2bba2", "98876"])
g.rows(23, 27, ["222", "2a2", "786"])  # a little vent under the cap

# the sails: one blade typed, the other three its mirror images
BLADE = [
    "OOOOOOOO............",
    "OLtstsNO............",
    ".OLststNO...........",
    "..OLMMMMMO..........",
    "...OLtstsNO.........",
    "....OLsttsNO........",
    ".....OLMMMMMO.......",
    "......OLtstsNO......",
    ".......OLtsstNO.....",
    "........OLMMMMMO....",
    ".........OLstsrNO...",
    "..........OLtssrNO..",
    "...........OLOOOOO..",
    "............OLO.....",
    ".............OLO....",
    "..............OLO...",
    "...............OLO..",
    "................OLO.",
    ".................OLO",
    "..................OL",
]
LOW = str.maketrans({"t": "s", "s": "r", "N": "M"})  # (the lower blades a shade darker)
SHADE = dict(zip("23456789wTFEDCBAZJKLMNPW", "22234567" + "7" + "EDCBAZZZ" + "JJKKLMNM"))


def over(x0, y0, part):
    """A sail in front of the tower: where its outline falls on the tower or the cap, that thing's own shade instead."""
    for j, row in enumerate(part):
        for i, ch in enumerate(row):
            under = g.g[y0 + j][x0 + i]
            g.put(x0 + i, y0 + j, SHADE.get(under, "J") if ch == "O" and under != "." else ch)


over(5, 1, BLADE)
over(24, 1, [r[::-1] for r in BLADE])
over(5, 20, [r.translate(LOW) for r in BLADE[::-1]])
over(24, 20, [r[::-1].translate(LOW) for r in BLADE[::-1]])
g.rows(22, 18, [".OOO.", "ONMLO", "OMWLO", "OLLKO", ".OOO."])
g.write("windmill_v2")
