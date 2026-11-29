"""The Star Shrine, tiers 1-3 (48 x 48), redrawn by hand to game/ART-STYLE.md: a gold star (GOLD, lit on its upper
left) floating over a carved stone pedestal (COLUMN: a lit cap, a round column shaded like a cylinder with a little star
carved in it, a base slab, the column's cast shade on the slab), a see-through ring of glow round the star; tier 2 adds
a stone arch (blocks in courses, lit on the left, the right pier in shade, a keystone); tier 3 a slate roof (BLUE),
ivy on the left pier and flowers at its feet. One #120c18 outline round the outside, the ground shadow lower right."""
from v2grid import Grid, OUTLINE, SHADOW

PAL = {"O": OUTLINE, "S": SHADOW,
       "1": "#1c1820", "2": "#2c2630", "3": "#403840", "4": "#564c54", "5": "#6e6268", "6": "#887a7e", "7": "#a29496",
       "8": "#bcaeac", "9": "#d6c8c0",
       "a": "#3a2008", "b": "#5e3a0e", "c": "#8a5c16", "d": "#b48420", "e": "#d8aa30", "f": "#f0cc4a", "g": "#fce47c",
       "h": "#fff6c0", "x": "#fce47c78", "y": "#fff6c0b8",
       "B": "#0c1430", "C": "#101c40", "D": "#142250", "E": "#1e3474", "F": "#2a4c98", "G": "#3a68b8", "H": "#5488d4",
       "i": "#317c3c", "j": "#469644", "k": "#66b04e", "l": "#92ca62",
       "m": "#ffa088", "n": "#f0604a", "z": "#f8e27a", "w": "#d2a834", "u": "#7eaae8", "v": "#3a68b8", "G2": ""}
del PAL["G2"]

PEDESTAL = [  # 20 x 14
    ".OOOOOOOOOOOOOOOOOO.",
    "O" + "998989889898988776" + "O",
    "O" + "665656566565655443" + "O",
    ".OO" + "54343434343332" + "OO.",
    "..O" + "87877676665443" + "O..",
    "..O" + "87876674665443" + "O..",
    "..O" + "87876443446543" + "O..",
    "..O" + "78776747645443" + "O..",
    "..O" + "87876787865433" + "O..",
    ".OO" + "78767676565443" + "OO.",
    "O" + "987" + "55454545454544" + "6" + "O",
    "O" + "776767667676766554" + "O",
    "O" + "554545445454544332" + "O",
    ".OOOOOOOOOOOOOOOOOOS",
]
STAR = [  # 11 x 10
    ".....O.....",
    "....OhO....",
    ".OOOhgfOOO.",
    "OhhhggffeeO",
    ".OhggffeeO.",
    "..OgffeeO..",
    ".OgffeedeO.",
    ".OffeOeddO.",
    "OfeOO.OOddO",
    "OOO.....OOO",
]
HALO = [  # 19 x 19, its middle on the star: a dotted ring of glow, brighter on the upper left
    "........y.y........",
    ".....y.y.x.x.x.....",
    "....y.y.....x.x....",
    "...y...........x...",
    "..y.............x..",
    ".y...............x.",
    "..y.............x..",
    ".y...............x.",
    "y.................x",
    ".y...............x.",
    "y.................x",
    ".x...............x.",
    "..x.............x..",
    ".x...............x.",
    "..x.............x..",
    "...x...........x...",
    "....x.x.....x.x....",
    ".....x.x.x.x.x.....",
    "........x.x........",
]
SPARKLES = [(20, 18, "y"), (19, 19, "y"), (21, 19, "y"), (20, 20, "y"), (30, 27, "y"), (29, 28, "x"), (31, 28, "x"),
            (30, 29, "x"), (17, 29, "x"), (31, 18, "x")]

ARCH = {  # row: the arch's ring above the piers (typed over the sketched silhouette)
    9: ".................." + "OOOOOOOOOOOO" + "..................",
    10: "................OO" + "898849998477" + "OO................",
    11: "..............OO" + "8787784898846766" + "OO..............",
    12: ".............O" + "87764767478774664655" + "O.............",
    13: "............O" + "876745" + "O" * 10 + "654544" + "O............",
    14: "...........O" + "87476" + "OO" + "." * 10 + "OO" + "65454" + "O...........",
    15: "..........O" + "88766" + "O" + "." * 14 + "O" + "64544" + "O..........",
    16: ".........O" + "88767" + "O" + "." * 16 + "O" + "55444" + "O.........",
    17: ".........O" + "8767" + "O" + "." * 18 + "O" + "5454" + "O.........",
    18: "........O" + "8776" + "O" + "." * 20 + "O" + "5544" + "O........",
    19: "........O" + "876" + "O" + "." * 22 + "O" + "544" + "O........",
}
LEFT = ["887", "767", "676", "545", "878", "677", "766", "454", "788", "676", "767", "445"]
RIGHT = ["665", "554", "545", "433", "656", "545", "455", "343", "566", "454", "545", "334"]
PLINTHS = {  # each pier's foot, stepping out away from the pedestal (a gap between them, no double outline)
    41: "......OOO" + "{L}" + "O" + "." * 22 + "O" + "{R}" + "OOO" + "......",
    42: "......O" + "86545" + "O" + "." * 22 + "O" + "75445" + "O" + "S" + ".....",
    43: "......O" + "77676" + "OS" + "." * 21 + "O" + "66565" + "OS" + ".....",
    44: "......O" + "65656" + "OS" + "." * 21 + "O" + "55454" + "OS" + ".....",
    45: "......O" + "54545" + "OS" + "." * 21 + "O" + "44343" + "OS" + ".....",
    46: "......OOOOOOOS" + "." * 21 + "OOOOOOOS" + ".....",
}


def arch(t):
    for y, row in ARCH.items():
        t.rows(0, y, [row])
    for i, y in enumerate(range(20, 41)):
        t.rows(0, y, ["........O" + LEFT[i % 12] + "O" + "." * 22 + "O" + RIGHT[i % 12] + "O........"])
    for y, row in PLINTHS.items():
        t.rows(0, y, [row.replace("{L}", LEFT[(41 - 20) % 12]).replace("{R}", RIGHT[(41 - 20) % 12])])


def pedestal_star(t, halo):
    t.rows(14, 33, PEDESTAL)
    for y in (43, 44, 45, 46):
        if t.g[y][34] == ".":  # (not over the arch's right plinth)
            t.put(34, y, "S")
    t.rows(16, 47, ["S" * 20])
    t.rows(19, 20, STAR)
    for j, row in enumerate(HALO):
        for i, ch in enumerate(row):
            if ch != "." and t.g[15 + j][15 + i] == ".":
                t.put(15 + i, 15 + j, ch)
    for x, y, ch in (SPARKLES if halo else []):
        if t.g[y][x] == ".":
            t.put(x, y, ch)


# ---------------------------------------------------------------- tier 1: the star over its pedestal
t = Grid(48, 48, PAL)
pedestal_star(t, False)
t.write("shrine_1_v2")

# ---------------------------------------------------------------- tier 2: under a stone arch
t = Grid(48, 48, PAL)
arch(t)
pedestal_star(t, False)
t.write("shrine_2_v2")

# ---------------------------------------------------------------- tier 3: a slate roof, ivy and flowers
t = Grid(48, 48, PAL)
arch(t)
t.rows(0, 1, [
    "." * 16 + "O" * 16 + "." * 16,
    "." * 14 + "O" + "HGGHGGHGGGFGGFGFFE" + "O" + "." * 14,
    "." * 12 + "O" + "GFFC" + "FGFC" + "FFEC" + "FEEC" + "EEDC" + "ED" + "O" + "." * 12,
    "." * 10 + "O" + "C" + "EEDC" + "EEDC" + "EDDC" + "EDDC" + "DDCC" + "DDCB" + "D" + "O" + "." * 10,
    "." * 8 + "O" + "FGFC" + "GFFC" + "FFEC" + "FEEC" + "FEEC" + "EEDC" + "EDDC" + "DD" + "O" + "." * 8,
    "." * 6 + "O" + "DC" + "EEEC" + "EEDC" + "EEDC" + "EDDC" + "EDDC" + "DDDC" + "DDCC" + "DDCB" + "O" + "." * 6,
    "." * 4 + "O" + "GFFC" + "FGFC" + "FFEC" + "FFEC" + "FEEC" + "EEDC" + "EEDC" + "EDDC" + "DDCC" + "DC" + "O" + "." * 4,
    "..." + "O" + "FEFEEFEEFEEECEECEECCECCDCCDCDCDDCDDBDDBD" + "O" + "...",
    "..." + "O" * 15 + "343343343434" + "O" * 15 + "...",
])
pedestal_star(t, True)
IVY = {  # row: (x, letter) ivy climbing the left pier and over the arch's shoulder
    15: [(12, "k"), (13, "j")], 16: [(11, "l"), (12, "j"), (14, "k")], 17: [(10, "k"), (11, "j"), (12, "i")],
    18: [(9, "j"), (11, "k")], 19: [(10, "l"), (11, "j")], 20: [(9, "k")], 21: [(10, "j"), (11, "k")],
    22: [(9, "i"), (10, "k")], 24: [(10, "l"), (11, "j")], 25: [(9, "k"), (10, "i")], 26: [(11, "k")],
    27: [(9, "k"), (10, "j")], 28: [(10, "l"), (11, "j")], 29: [(9, "j"), (10, "k")], 30: [(8, "j"), (10, "k")],
    31: [(7, "j"), (9, "i")], 32: [(8, "k"), (9, "l")], 33: [(9, "j"), (11, "j")], 34: [(7, "k"), (10, "l")],
    35: [(9, "j"), (10, "k")], 36: [(8, "i"), (11, "k")], 37: [(9, "k")], 38: [(10, "j")]}
for y, leaves in IVY.items():
    for x, ch in leaves:
        t.put(x, y, ch)
t.rows(3, 42, [".m.", "mzn", ".n.", ".j.", ".k."])
t.rows(42, 42, [".z.", "zww", ".w.", ".j.", ".k."])
t.rows(0, 43, [".u.", "uzv", ".j."])
t.write("shrine_3_v2")
