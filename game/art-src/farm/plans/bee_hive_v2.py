"""The Spelling Bee Hive, tiers 1-3, redrawn by hand to game/ART-STYLE.md: straw skeps (HAY) coiled in bands (a lit
top line, a body row, a dark groove), shaded like a bell lit from the top left, a dark entrance (the ramp's darkest,
not the outline) with a lit sill; tier 1 on a stone slab (ROCK), tier 2 on a plank stand (PLANK) with flowers, tier 3
two skeps on a shelf under a tiled roof (ROOF) with a honey pot (GOLD). One #120c18 outline, the skep's cast shade on
what it stands on, a few bees, the ground shadow to the lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "a": "#2e1c10", "b": "#4a3016", "c": "#6a481c", "d": "#8c6424", "e": "#ac802e", "f": "#c69c3c", "g": "#dcb652",
       "h": "#ecd074", "i": "#f8e8a2",
       "2": "#241c2c", "3": "#342a3c", "4": "#463a4e", "5": "#5a4c60", "6": "#706070", "7": "#8a7a86", "8": "#a8989e",
       "9": "#c8b8b4",
       "J": "#2e1c14", "K": "#46291a", "L": "#5e3a22", "M": "#7a4e2c", "N": "#966636", "P": "#b28048", "Q": "#cc9e62",
       "R": "#e2bc84",
       "k": "#241c2c", "y": "#ecc84c", "w": "#e6eef8",
       "m": "#ffa088", "n": "#f0604a", "u": "#7eaae8", "v": "#3a68b8", "z": "#f8e27a", "x": "#d2a834",
       "G": "#3a8443", "H": "#7db756",
       "A": "#3e1414", "B": "#5c1e18", "C": "#7c2c1e", "D": "#9a3e26", "E": "#b45430", "F": "#cc6e40", "T": "#e08e58",
       "1": "#5e3a0e", "!": "#8a5c16", "W": "#b48420", "$": "#d8aa30", "%": "#f0cc4a", "&": "#fce47c"}

SKEP = [  # 17 x 16: the straw skep, its bottom row standing on whatever is under it
    "......OOOOO......",
    "....OOihhgfOO....",
    "...OihhghgffeO...",
    "..OfeddcdccbcbO..",
    ".OihhghghggffedO.",
    "OhggfgfgffefeedcO",
    "OfeddedcdccbcbbaO",
    "OihhghghggfgffedO",
    "OhgfgfgffefeedccO",
    "OfededdcdcdcbbbaO",
    "OhhhghgghgfgfeedO",
    "OhgggfgfffefeddcO",
    "OfeddedcaccbcbbaO",
    "OihhghgaaagffeedO",
    "OhggfgfaaaefeedcO",
    "OedcdcdghgcdcbbaO",
]
SKEP_B = [  # the same skep, coiled a little differently (nothing repeats exactly)
    "......OOOOO......",
    "....OOhihgfOO....",
    "...OhihghgfeeO...",
    "..OedddcdcbcbbO..",
    ".OhihgghghgffedO.",
    "OhgffgfgfefeedcO",
    "OfedeedcdcbcbbaO",
    "OhihghgggfgfeedO",
    "OhgfggfffeefedcO",
    "OfeddedcdccbcbaO",
    "OihhggghgffgeedO",
    "OgggffgffeefddcO",
    "OeddeddcacbcbbaO",
    "OhhhgggaaafgeedO",
    "OhgffgfaaafeedcO",
    "OddcdcdghgccbbaO",
]
BEE = ["w.", "yk"]
FLOWER = {"pink": [".m.", "mzn", ".n.", ".G.", ".H."], "blue": [".u.", "uzv", ".v.", ".G.", ".H."],
          "yellow": [".z.", "zxx", ".x.", ".G.", ".H."]}

# ---------------------------------------------------------------- tier 1: one skep on a stone slab
t = Grid(32, 32, PAL)
t.rows(6, 25, [
    ".OOOOOOOOOOOOOOOOOOO.",
    "O" + "9" + "65545454444544443" + "6" + "O",
    "O" + "8987898787878787766" + "O",
    "O" + "5545454544545444443" + "O",
    "O" + "4434343433434333332" + "O",
    ".OOOOOOOOOOOOOOOOOOOS",
    "..SSSSSSSSSSSSSSSSSSSS",
])
for y in (27, 28, 29):
    t.put(27, y, "S")
t.rows(8, 10, SKEP)
t.rows(26, 11, BEE)
t.rows(4, 16, BEE)
t.write("bee_hive_1_v2")

# ---------------------------------------------------------------- tier 2: a skep on a plank stand, flowers at its feet
t = Grid(32, 32, PAL)
t.rows(4, 18, [
    "OOOOOOOOOOOOOOOOOOOOOOOO",
    "O" + "PQPQ" + "KLKKLKKLKLKKKLKKK" + "N" + "O",
    "O" + "RQRQQRQRQQRQRQQRQRQQPP" + "O",
    "O" + "NMNMMNNMNMNMNMMNMNMNML" + "O",
    "O" + "LKLKKLKLKLKLKKLKLKLKKJ" + "O",
    "OOOOOOOOOOOOOOOOOOOOOOOO",
])
t.rows(5, 24, ["OPMO..............OMLO", "ONLO..............OLKO", "OPMO..............OMLO", "OPLO..............OLKO",
               "ONMOSSSSSSSSSSSSSSOMLO", "OPLOSSSSSSSSSSSSSSOLKO", "OOOOSSSSSSSSSSSSSSOOOOS"])
t.rows(6, 31, ["SSSSSSSSSSSSSSSSSSSSSSS"])
for y in (20, 21, 22, 23):
    t.put(28, y, "S")
t.rows(8, 3, SKEP_B)
t.rows(0, 26, FLOWER["pink"])
t.rows(14, 27, FLOWER["blue"])
t.rows(28, 26, FLOWER["yellow"])
t.rows(27, 5, BEE)
t.rows(4, 1, BEE)
for x, ch in ((6, "L"), (7, "K"), (24, "K"), (25, "J")):
    t.put(x, 23, ch)  # (the stand's legs run up into the board: no dark line between them)
t.write("bee_hive_2_v2")

# ---------------------------------------------------------------- tier 3: two skeps on a shelf under a tiled roof
t = Grid(48, 48, PAL)
ROOF = [
    "......" + "O" * 36 + "......",
    ".....O" + "TTFTTFTTFTFTFTFFTFFTFFEFFEFEFEEFEEDE" + "O.....",
    "....O" + "FTFCTFFCFTFCTFFCFFECFFECFEECFEECEEDCEE" + "O....",
    "...O" + "C" + "EEEC" + "EEDC" + "EEDC" + "EDDC" + "EDDC" + "DDDC" + "DDDC" + "DDBC" + "DDBC" + "DDB" + "O...",
    "..O" + "FTFC" + "TFFC" + "FTFC" + "TFFC" + "FTFC" + "FFEC" + "FFEC" + "FEEC" + "FEEC" + "EEDC" + "ED" + "O..",
    ".O" + "C" + "EEEC" + "EEEC" + "EEDC" + "EEDC" + "EDDC" + "EDDC" + "DDDC" + "DDDC" + "DDBC" + "DDBC" + "DDB" + "O.",
    ".O" + "TFC" + "TFFC" + "FTFC" + "TFFC" + "FFEC" + "FFEC" + "FEEC" + "FEEC" + "EEDC" + "EEDC" + "EDDC" + "E" + "O.",
    ".O" + "EEC" + "EEEC" + "EEDC" + "EEDC" + "EDDC" + "EDDC" + "DDDC" + "DDDC" + "DDBC" + "DDBC" + "DBBC" + "D" + "O.",
    ".O" + "CBCBBCBCBBCBBCBBABBCBBABBABAABBAABAABAAABAAA" + "O.",
]
t.rows(0, 5, ROOF)
WALL = ["JJKJJJJKJJJJJKJJJJKJJJJJKJJJJKJJJJJKJJ", "JKJJKJJKJJJKJKJJKJJJKJKJJKJJJKJKJJKJJJ",
        "JKLKJKLKJKKLJKLKJKLKJKLKJKKLJKLKJKLKJK", "JLKKJKLKJKLLJKLKJLKKJKLKJKLLJLKKJKLKJK",
        "JKLKJLKKJKLKJKKLJKLKJLKKJKLKJKKLJKLKJL", "JKKLJKLKJLKKJKLKJKKLJKLKJLKKJKLKJKKLJK"]
POST_L = ["OPM", "OQN", "OPN", "OQM"]
POST_R = ["MKO", "LKO", "MJO", "LKO"]
for i, y in enumerate(range(14, 30)):
    t.rows(0, y, [".." + POST_L[i % 4] + WALL[min(i, 2) if i < 3 else 2 + (i % 4)] + POST_R[i % 4] + ".."])
t.rows(6, 15, SKEP)
t.rows(25, 15, SKEP_B)
t.rows(2, 30, [
    "O" + "LKLKKLKLKKLKLKKLKLKKLKLKKLKLKKLKLKKLKLKKLK" + "O",
    "O" + "QPQP" + "LKLLKLLKLLKLLKLKL" + "P" + "Q" + "LKLLKLKLLKLLKLLKL" + "PN" + "O",
    "O" + "RQRQQRQRRQRQQRQRQRRQRQQRQRQRRQRQQRQRQRQQPP" + "O",
    "O" + "NMNMMNMNNMNMMNMNMNNMNMMNMNMNNMNMMNMNMNMMLL" + "O",
    "O" + "LKLKKLKLLKLKKLKLKLLKLKKLKLKLLKLKKLKLKLKKJJ" + "O",
    "OPM" + "O" * 38 + "LKO",
])
for i, y in enumerate(range(36, 46)):
    t.rows(2, y, [POST_L[i % 4] + "O" + ("S" * 36 if y >= 43 else "." * 36) + "O" + POST_R[i % 4]])
t.rows(2, 46, ["OOOO" + "S" * 36 + "OOOOS"])
t.rows(4, 47, ["S" * 44])
t.rows(19, 37, [  # a clay honey pot: its rim, the honey inside, a neck, a round belly with a drip
    "..OOOOOO..",
    ".OTFFEEDO.",
    ".O%&$$W!O.",
    "..OEDDCO..",
    ".OF$EEDCO.",
    "OTF$FEDCBO",
    "OFFEEDDCBO",
    ".OEEDCCBO.",
    "..OOOOOO..",
])
for y in range(15, 30):  # where a skep's outline lies against the dark back wall, the wall's darkest instead
    for x in range(5, 43):
        row, near = t.g[y], (t.g[y][x - 1], t.g[y][x + 1], t.g[y - 1][x])
        if row[x] == "O" and "." not in (row[x - 1], row[x + 1]) and any(c in "JKL" for c in near):
            t.g[y][x] = "J"
t.rows(43, 18, BEE)
t.rows(2, 21, BEE)
t.rows(23, 33, ["w.", "yk"])
t.write("bee_hive_3_v2")
